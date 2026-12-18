import { describe, expect, test } from "vitest";
import { checkTemplate, isSafeUrl, plainSubject, renderEmail, STARTERS } from "@/lib/email";
import { templateSchema, type Block, type Template } from "@/lib/template-schema";

const sender = { name: "Riverside Garden", postal_address: "100 Example Street" };
const ann = { email: "ann@example.com", first_name: "Ann", last_name: "Lee" };
const nameless = { email: "x@example.com", first_name: " ", last_name: "" };
const make = (blocks: Block[], rest: Partial<Template> = {}): Template => ({ name: "T", subject: "Hello", preheader: "", blocks, ...rest });
const render = (template: Template, person = ann) => renderEmail(template, sender, person, "https://patchmade.app/u/abc");
const problems = (template: Template) => checkTemplate(template, sender).map((issue) => `${issue.level}: ${issue.message}`);

describe("merge fields", () => {
  const greeting = make([{ type: "text", text: "Hi {{first_name|friend}}, {{ email }}" }], { subject: "For {{first_name|you}}" });

  test("use the name, or the fallback when it is missing", () => {
    expect(render(greeting)).toMatchObject({ subject: "For Ann", text: expect.stringContaining("Hi Ann, ann@example.com") });
    expect(render(greeting, nameless)).toMatchObject({ subject: "For you", text: expect.stringContaining("Hi friend, x@example.com") });
  });

  test("a name that looks like a field is not filled in again", () => {
    expect(render(greeting, { ...ann, first_name: "{{email}}" }).text).toContain("Hi {{email}}, ann@");
  });

  test("missing fallbacks, unknown fields and broken brackets are errors", () => {
    const found = problems(make([{ type: "text", text: "{{first_name}} {{first_name| }} {{phone|x}} {{first_name|a" }])).join("\n");
    expect(found.match(/no fallback/g)).toHaveLength(2);
    expect(found).toContain("{{phone}}, which we don't have");
    expect(found).toContain("aren't a complete field");
  });
});

describe("safety", () => {
  test("nothing people type can become HTML", () => {
    const evil = `"><script>alert(1)</script><img src=x onerror='alert(1)'>`;
    const { html } = renderEmail(
      make(
        [
          { type: "heading", text: evil },
          { type: "text", text: `${evil} {{first_name|${"x"}}}` },
          { type: "image", url: "https://example.com/a.png?\"onload=alert(1)", alt: evil, decorative: false },
          { type: "button", label: evil, url: "https://example.com/?a='\"><script>" },
        ],
        { subject: evil, preheader: evil },
      ),
      { name: evil, postal_address: evil },
      { ...ann, first_name: evil },
      'https://patchmade.app/u/"><script>',
    );
    expect(html).not.toMatch(/<script/i);
    expect(html.match(/<img/g)).toHaveLength(1);
    expect(html).not.toMatch(/<[^>]*"\s*onload=/);
  });

  test("only secure web links are allowed", () => {
    for (const bad of ["javascript:alert(1)", "http://example.com", "data:text/html,x", "https://", "https://localhost", "https://user:pass@example.com", "example.com", ""]) {
      expect(isSafeUrl(bad), bad).toBe(false);
      expect(render(make([{ type: "button", label: "Go", url: bad }, { type: "image", url: bad, alt: "x", decorative: false }])).html).not.toMatch(/<img|>Go</);
    }
    expect(isSafeUrl("https://example.com/a?b=c")).toBe(true);
  });

  test("a subject cannot carry extra email headers", () => {
    expect(render(make([], { subject: "Hi {{first_name|x}}" }), { ...ann, first_name: "A\r\nBcc: all@example.com" }).subject).toBe("Hi A Bcc: all@example.com");
  });
});

describe("the footer", () => {
  test("always has the sender, address and unsubscribe link, in both versions", () => {
    const { html, text } = render(make([]));
    for (const version of [html, text]) {
      expect(version).toContain("Riverside Garden, 100 Example Street");
      expect(version).toContain("https://patchmade.app/u/abc");
    }
  });
  test("a missing address blocks sending", () => {
    expect(checkTemplate(STARTERS.newsletter!, { ...sender, postal_address: " " })).toMatchObject([{ level: "error" }]);
  });
});

describe("checks", () => {
  test("starter templates are valid and have no problems", () => {
    for (const starter of Object.values(STARTERS)) {
      expect(templateSchema.parse(starter)).toEqual(starter);
      expect(problems(starter)).toEqual([]);
    }
  });

  test("finds mistakes people would notice too late", () => {
    const found = problems(
      make(
        [
          { type: "image", url: "https://example.com/a.png", alt: "", decorative: false },
          { type: "image", url: "https://example.com/a.png", alt: "", decorative: true },
          { type: "button", label: "Click here", url: "https://example.com" },
          { type: "text", text: "  " },
        ],
        { subject: "Re: your account" },
      ),
    );
    expect(found).toEqual([
      expect.stringContaining("starts like a reply"),
      expect.stringContaining("Block 1 needs a description"),
      expect.stringContaining("warning: Block 3 says"),
      expect.stringContaining("warning: Block 4 is empty"),
    ]);
    expect(problems(make([{ type: "divider" }], { subject: "" }))).toEqual(["error: Write a subject.", "error: Add something for people to read."]);
  });
});

test("the email has the structure screen readers need", () => {
  const { html } = render(make([{ type: "text", text: "One\n\nTwo\nlines" }, { type: "heading", text: "A" }, { type: "heading", text: "B" }]));
  expect(html).toContain('<html lang="en" dir="ltr">');
  expect(html.match(/<h1/g)).toHaveLength(1);
  expect(html.match(/<h2/g)).toHaveLength(1);
  expect(html.match(/<p /g)).toHaveLength(2);
  expect(html).toContain("Two<br>lines");
  expect(html.match(/<table(?! role="presentation")/g)).toBeNull();
});

test("titles and lists show a subject without the name code", () => {
  expect(plainSubject("Hello {{first_name|there}},  it's\nspring")).toBe("Hello there, it's spring");
  expect(plainSubject("Plain")).toBe("Plain");
});
