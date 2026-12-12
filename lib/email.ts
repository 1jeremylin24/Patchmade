import { z } from "zod";

// Turns a template into the email a person gets. Everything people typed is escaped, and there is
// no way to add raw HTML, so a name or a paragraph can never become code in someone's inbox.

const url = z.string().trim().max(2000);
export const blockSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("heading"), text: z.string().max(200) }),
  z.object({ type: z.literal("text"), text: z.string().max(5000) }),
  z.object({ type: z.literal("image"), url, alt: z.string().max(300), decorative: z.boolean() }),
  z.object({ type: z.literal("button"), label: z.string().max(100), url }),
  z.object({ type: z.literal("divider") }),
]);
export type Block = z.infer<typeof blockSchema>;

export const templateSchema = z.object({
  name: z.string().trim().min(1, "Give the template a name.").max(100, "Use a name of 100 characters or fewer."),
  subject: z.string().trim().max(200, "Use a subject of 200 characters or fewer."),
  preheader: z.string().trim().max(200, "Use preview text of 200 characters or fewer."),
  blocks: z.array(blockSchema).max(50, "Use 50 blocks or fewer."),
});
export type Template = z.infer<typeof templateSchema>;

export type Person = { email: string; first_name: string; last_name: string };
export type Sender = { name: string; postal_address: string };
export type Email = { subject: string; html: string; text: string };

// {{first_name|friend}}: the part after the bar is used when we don't know the name.
const FIELD = /\{\{\s*([a-z_]+)\s*(?:\|([^{}]*))?\}\}/g;
const FIELDS = ["first_name", "last_name", "email"] as const;
const isField = (name: string): name is (typeof FIELDS)[number] => FIELDS.some((field) => field === name);

function fill(text: string, person: Person): string {
  return text.replace(FIELD, (original, name: string, fallback: string | undefined) =>
    isField(name) ? person[name].trim() || (fallback ?? "").trim() : original,
  );
}

const ESCAPES: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
const escapeHtml = (text: string): string => text.replace(/[&<>"']/g, (character) => ESCAPES[character] ?? character);

/** Only secure web addresses. This also rules out "javascript:" links. */
export function isSafeUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:" && parsed.hostname.includes(".") && !parsed.username && !parsed.password;
  } catch {
    return false;
  }
}

export type Issue = { level: "error" | "warning"; message: string; block?: number };

/** Everything that would embarrass the sender or shut a reader out. Errors must be fixed before sending. */
export function checkTemplate(template: Template, sender: Sender): Issue[] {
  const issues: Issue[] = [];
  const add = (level: Issue["level"], message: string, block?: number): void => {
    issues.push(block === undefined ? { level, message } : { level, message, block });
  };
  const checkFields = (text: string, where: string, block?: number): void => {
    for (const [, name = "", fallback] of text.matchAll(FIELD)) {
      if (!isField(name)) add("error", `${where} uses {{${name}}}, which we don't have. Use first_name, last_name or email.`, block);
      else if (name !== "email" && !fallback?.trim()) {
        add("error", `${where} uses {{${name}}} with no fallback. Write {{${name}|friend}} so nobody gets a blank.`, block);
      }
    }
    if (/\{\{|\}\}/.test(text.replace(FIELD, ""))) add("error", `${where} has curly brackets that aren't a complete field.`, block);
  };

  if (!template.subject.trim()) add("error", "Write a subject.");
  checkFields(template.subject, "The subject");
  checkFields(template.preheader, "The preview text");
  if (template.subject.length > 70) add("warning", "The subject is over 70 characters, so phones will cut it off.");
  if (/^\s*(re|fwd?)\s*:/i.test(template.subject)) {
    add("error", "The subject starts like a reply or forward. Misleading subject lines are against US law.");
  }
  if (!sender.postal_address.trim()) add("error", "Add your organization's postal address. The law requires it in the footer.");
  if (!template.blocks.some((block) => block.type !== "divider")) add("error", "Add something for people to read.");

  template.blocks.forEach((block, i) => {
    const where = `Block ${i + 1}`;
    if (block.type === "heading" || block.type === "text") {
      if (!block.text.trim()) add("warning", `${where} is empty and will be left out.`, i);
      checkFields(block.text, where, i);
    }
    if (block.type === "image") {
      if (!isSafeUrl(block.url)) add("error", `${where} needs an image address that starts with https://`, i);
      if (!block.decorative && !block.alt.trim()) {
        add("error", `${where} needs a description for people who can't see the image.`, i);
      }
    }
    if (block.type === "button") {
      if (!block.label.trim()) add("error", `${where} needs button text.`, i);
      if (!isSafeUrl(block.url)) add("error", `${where} needs a link that starts with https://`, i);
      if (/^(click here|here|read more|learn more|link)$/i.test(block.label.trim())) {
        add("warning", `${where} says "${block.label.trim()}". Say where it goes, such as "See the spring schedule".`, i);
      }
      checkFields(block.label, where, i);
    }
  });
  return issues;
}

const FONT = "font-family:'Segoe UI',Helvetica,Arial,sans-serif";
const row = (content: string, padding = "0 0 20px"): string => `<tr><td style="padding:${padding}">${content}</td></tr>`;

function blockToHtml(block: Block, person: Person, level: 1 | 2): string {
  switch (block.type) {
    case "heading": {
      const size = level === 1 ? "26px;line-height:32px" : "20px;line-height:28px";
      return row(
        `<h${level} dir="auto" style="margin:0;${FONT};font-size:${size};font-weight:600;color:#1b1a17">${escapeHtml(fill(block.text, person))}</h${level}>`,
      );
    }
    case "text":
      return fill(block.text, person)
        .split(/\n\s*\n/)
        .filter((paragraph) => paragraph.trim())
        .map((paragraph) =>
          row(
            `<p dir="auto" style="margin:0;${FONT};font-size:16px;line-height:25px;color:#1b1a17">${escapeHtml(paragraph.trim()).replace(/\n/g, "<br>")}</p>`,
          ),
        )
        .join("");
    case "image":
      if (!isSafeUrl(block.url)) return "";
      // An empty alt tells screen readers to skip a picture that is only decoration.
      return row(
        `<img src="${escapeHtml(block.url)}" alt="${block.decorative ? "" : escapeHtml(block.alt)}" width="520" style="display:block;width:100%;max-width:520px;height:auto;border:0;${FONT};font-size:16px;color:#1b1a17">`,
      );
    case "button":
      if (!isSafeUrl(block.url)) return "";
      return row(
        `<a href="${escapeHtml(block.url)}" style="display:inline-block;padding:12px 20px;background-color:#c2410c;border-radius:6px;${FONT};font-size:16px;line-height:24px;font-weight:600;color:#ffffff;text-decoration:none">${escapeHtml(fill(block.label, person))}</a>`,
      );
    case "divider":
      return row('<hr style="margin:0;border:0;border-top:1px solid #dedad1">');
  }
}

function blockToText(block: Block, person: Person): string {
  switch (block.type) {
    case "heading":
    case "text":
      return fill(block.text, person).trim();
    case "image":
      return block.decorative || !block.alt.trim() ? "" : `[Image: ${block.alt.trim()}]`;
    case "button":
      return isSafeUrl(block.url) ? `${fill(block.label, person).trim()}: ${block.url}` : "";
    case "divider":
      return "----";
  }
}

const isEmpty = (block: Block): boolean => (block.type === "heading" || block.type === "text") && !block.text.trim();

export function renderEmail(template: Template, sender: Sender, person: Person, unsubscribeUrl: string): Email {
  // Line breaks in a subject could be used to slip in extra email headers.
  const subject = fill(template.subject, person).replace(/\s+/g, " ").trim();
  const preheader = fill(template.preheader, person).trim();
  const blocks = template.blocks.filter((block) => !isEmpty(block));
  const firstHeading = blocks.findIndex((block) => block.type === "heading");
  const reason = `You're getting this because you agreed to hear from ${sender.name}.`;

  const html = `<!doctype html>
<html lang="en" dir="ltr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light">
<title>${escapeHtml(subject) || "Email"}</title>
</head>
<body style="margin:0;padding:0;background-color:#f7f5f0">
${preheader ? `<div style="display:none;max-height:0;overflow:hidden">${escapeHtml(preheader)}</div>` : ""}
<div role="article" aria-roledescription="email" aria-label="${escapeHtml(subject) || "Email"}" lang="en" dir="ltr">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;background-color:#ffffff;text-align:left"><tr><td style="padding:28px 20px 8px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="table-layout:fixed;word-break:break-word">
${blocks.map((block, i) => blockToHtml(block, person, i === firstHeading ? 1 : 2)).join("\n")}
</table>
</td></tr></table>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;text-align:left"><tr><td style="padding:20px;${FONT};font-size:14px;line-height:21px;color:#5f5b53">
${escapeHtml(reason)}<br>
${escapeHtml(sender.name)}, ${escapeHtml(sender.postal_address)}<br>
<a href="${escapeHtml(unsubscribeUrl)}" style="color:#5f5b53;text-decoration:underline">Unsubscribe</a>
</td></tr></table>
</td></tr></table>
</div>
</body>
</html>`;

  const text = [
    ...blocks.map((block) => blockToText(block, person)).filter(Boolean),
    "----",
    `${reason}\n${sender.name}, ${sender.postal_address}\nUnsubscribe: ${unsubscribeUrl}`,
  ].join("\n\n");

  return { subject, html, text };
}

export const STARTERS: Record<string, Template> = {
  newsletter: {
    name: "Newsletter",
    subject: "This month at the garden",
    preheader: "What's growing, and how to help",
    blocks: [
      { type: "heading", text: "This month at the garden" },
      { type: "text", text: "Hi {{first_name|there}},\n\nHere's what happened since we last wrote, and what's coming up." },
      { type: "heading", text: "What's new" },
      { type: "text", text: "Write two or three sentences about your news." },
      { type: "button", label: "Read the full update", url: "https://example.com/news" },
    ],
  },
  event: {
    name: "Event invitation",
    subject: "You're invited: spring planting day",
    preheader: "Saturday at 10 am. Tools provided.",
    blocks: [
      { type: "heading", text: "Spring planting day" },
      { type: "text", text: "Hi {{first_name|there}},\n\nJoin us to plant this year's vegetables. No experience needed." },
      { type: "text", text: "When: Saturday, 10 am to 1 pm\nWhere: the main gate\nBring: gloves and water" },
      { type: "button", label: "Tell us you're coming", url: "https://example.com/planting-day" },
    ],
  },
  reminder: {
    name: "Short reminder",
    subject: "Reminder: membership renewals close Friday",
    preheader: "It takes about two minutes",
    blocks: [
      { type: "text", text: "Hi {{first_name|there}},\n\nMembership renewals close this Friday. If you've already renewed, thank you. You don't need to do anything." },
      { type: "button", label: "Renew your membership", url: "https://example.com/renew" },
    ],
  },
};
