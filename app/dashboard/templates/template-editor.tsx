"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { Button, fieldStyles } from "@/components/button";
import { checkTemplate, renderEmail, type Block, type Sender, type Template } from "@/lib/email";
import { saveTemplate } from "./actions";

// The id only exists in the browser. It lets React keep track of a block while it moves.
type Item = { id: number; block: Block };

const NEW_BLOCKS: { label: string; block: Block }[] = [
  { label: "Heading", block: { type: "heading", text: "" } },
  { label: "Text", block: { type: "text", text: "" } },
  { label: "Image", block: { type: "image", url: "", alt: "", decorative: false } },
  { label: "Button", block: { type: "button", label: "", url: "" } },
  { label: "Divider", block: { type: "divider" } },
];
const NAMES: Record<Block["type"], string> = {
  heading: "Heading",
  text: "Text",
  image: "Image",
  button: "Button",
  divider: "Divider",
};
const READERS = {
  named: { email: "ben.hartley@example.com", first_name: "Ben", last_name: "Hartley" },
  nameless: { email: "george.p@example.com", first_name: "", last_name: "" },
};
const VIEWS = { phone: "Phone", desktop: "Desktop", text: "Plain text" } as const;

type Props = { id: string | null; initial: Template; sender: Sender; canEdit: boolean };

export function TemplateEditor({ id, initial, sender, canEdit }: Props) {
  const router = useRouter();
  const [details, setDetails] = useState({ name: initial.name, subject: initial.subject, preheader: initial.preheader });
  const [items, setItems] = useState<Item[]>(() => initial.blocks.map((block, i) => ({ id: i, block })));
  const nextId = useRef(initial.blocks.length);
  const [saved, setSaved] = useState(() => JSON.stringify(initial));
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [announcement, setAnnouncement] = useState("");
  const [view, setView] = useState<keyof typeof VIEWS>("phone");
  const [reader, setReader] = useState<keyof typeof READERS>("named");
  const [pending, startTransition] = useTransition();
  const blockList = useRef<HTMLOListElement>(null);
  const focusBlock = useRef<number | null>(null);

  const template = useMemo<Template>(() => ({ ...details, blocks: items.map((item) => item.block) }), [details, items]);
  const current = JSON.stringify(template);
  const unsaved = current !== saved || (id === null && canEdit);
  const issues = useMemo(() => checkTemplate(template, sender), [template, sender]);
  const email = useMemo(
    () => renderEmail(template, sender, READERS[reader], "https://patchmade.app/unsubscribe/example"),
    [template, sender, reader],
  );

  useEffect(() => {
    if (current === saved) return;
    const warn = (event: BeforeUnloadEvent): void => event.preventDefault();
    // The browser only warns when leaving the site. Links inside the app need their own question.
    const ask = (event: MouseEvent): void => {
      const link = event.target instanceof Element ? event.target.closest("a[href]") : null;
      if (link && !window.confirm("Leave without saving your changes?")) {
        event.preventDefault();
        event.stopPropagation();
      }
    };
    window.addEventListener("beforeunload", warn);
    document.addEventListener("click", ask, true);
    return () => {
      window.removeEventListener("beforeunload", warn);
      document.removeEventListener("click", ask, true);
    };
  }, [current, saved]);

  // After adding or removing a block, put the keyboard somewhere useful instead of losing its place.
  useEffect(() => {
    if (focusBlock.current === null) return;
    blockList.current?.querySelector<HTMLElement>(`[data-block="${focusBlock.current}"]`)?.focus();
    focusBlock.current = null;
  }, [items]);

  function change(itemId: number, block: Block): void {
    setItems(items.map((item) => (item.id === itemId ? { ...item, block } : item)));
  }

  function add(block: Block): void {
    const item = { id: nextId.current++, block };
    focusBlock.current = item.id;
    setItems([...items, item]);
    setAnnouncement(`${NAMES[block.type]} added as block ${items.length + 1}.`);
  }

  function move(from: number, to: number): void {
    const item = items[from];
    if (!item || to < 0 || to >= items.length) return;
    const rest = items.filter((other) => other !== item);
    setItems([...rest.slice(0, to), item, ...rest.slice(to)]);
    setAnnouncement(`${NAMES[item.block.type]} moved to position ${to + 1} of ${items.length}.`);
  }

  function remove(index: number): void {
    const next = items.filter((_, i) => i !== index);
    focusBlock.current = (next[index] ?? next[index - 1])?.id ?? null;
    setItems(next);
    setAnnouncement(`Block ${index + 1} removed.`);
  }

  function save(): void {
    setError("");
    setMessage("");
    startTransition(async () => {
      try {
        const result = await saveTemplate(id, template);
        if (!result.ok) return setError(result.error);
        setSaved(current);
        setMessage("Saved.");
        if (id === null) router.replace(`/dashboard/templates/${result.data}`);
      } catch {
        setError("We couldn't reach Patchmade. Your changes are still here, so check your connection and save again.");
      }
    });
  }

  return (
    <div className="grid gap-x-10 gap-y-12 xl:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]">
      <form
        className="min-w-0"
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
      >
        <fieldset disabled={!canEdit} className="min-w-0 space-y-5">
          <Field id="name" label="Template name" help="Only you see this.">
            <input
              id="name"
              required
              maxLength={100}
              value={details.name}
              aria-describedby="name-help"
              onChange={(e) => setDetails({ ...details, name: e.target.value })}
              className={fieldStyles}
            />
          </Field>
          <Field id="subject" label="Subject" help="Add a name with {{first_name|there}}. The word after the bar is used when we don't know it.">
            <input
              id="subject"
              maxLength={200}
              value={details.subject}
              aria-describedby="subject-help"
              onChange={(e) => setDetails({ ...details, subject: e.target.value })}
              className={fieldStyles}
            />
          </Field>
          <Field id="preheader" label="Preview text" help="Shown after the subject in most inboxes.">
            <input
              id="preheader"
              maxLength={200}
              value={details.preheader}
              aria-describedby="preheader-help"
              onChange={(e) => setDetails({ ...details, preheader: e.target.value })}
              className={fieldStyles}
            />
          </Field>

          <h2 className="pt-4 text-lg font-semibold">Content</h2>
          <ol ref={blockList} className="space-y-4">
            {items.map(({ id: itemId, block }, i) => (
              <li key={itemId}>
                <fieldset
                  data-block={itemId}
                  tabIndex={-1}
                  className="min-w-0 rounded-md border border-line bg-surface p-4"
                >
                  <legend className="float-left text-sm font-semibold">
                    {i + 1}. {NAMES[block.type]}
                  </legend>
                  <div className="clear-left pt-3">
                    <BlockFields id={`block-${itemId}`} block={block} onChange={(next) => change(itemId, next)} />
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {/* aria-disabled, not disabled, so the keyboard keeps its place at either end. */}
                    <Button
                      kind="secondary"
                      aria-label={`Move block ${i + 1} up`}
                      aria-disabled={i === 0}
                      className="aria-disabled:opacity-60"
                      onClick={() => move(i, i - 1)}
                    >
                      Up
                    </Button>
                    <Button
                      kind="secondary"
                      aria-label={`Move block ${i + 1} down`}
                      aria-disabled={i === items.length - 1}
                      className="aria-disabled:opacity-60"
                      onClick={() => move(i, i + 1)}
                    >
                      Down
                    </Button>
                    <Button kind="secondary" aria-label={`Remove block ${i + 1}`} onClick={() => remove(i)}>
                      Remove
                    </Button>
                  </div>
                </fieldset>
              </li>
            ))}
          </ol>
          <div role="group" aria-label="Add a block" className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-semibold">Add:</span>
            {NEW_BLOCKS.map(({ label, block }) => (
              <Button key={label} kind="secondary" disabled={items.length >= 50} onClick={() => add(block)}>
                {label}
              </Button>
            ))}
          </div>
        </fieldset>
        <p role="status" className="sr-only">
          {announcement}
        </p>

        <section aria-labelledby="checks" className="mt-10 border-t border-line pt-6">
          <h2 id="checks" className="text-lg font-semibold">
            Checks
          </h2>
          {issues.length === 0 ? (
            <p className="mt-2 text-sm text-ok">We didn&apos;t find any problems.</p>
          ) : (
            <ul className="mt-2 space-y-2 text-sm">
              {issues.map((issue, i) => (
                <li key={i} className="break-words">
                  <strong className={issue.level === "error" ? "text-bad" : "text-accent-ink"}>
                    {issue.level === "error" ? "Fix before sending:" : "Worth a look:"}
                  </strong>{" "}
                  {issue.message}
                </li>
              ))}
            </ul>
          )}
        </section>

        {canEdit && (
          <div className="mt-8 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-line pt-6">
            <Button type="submit" disabled={pending}>
              {pending ? "Saving..." : "Save template"}
            </Button>
            <p role="status" className="text-sm text-muted">
              {unsaved ? (pending ? "" : "Not saved yet") : message}
            </p>
            <div role="alert" className="basis-full empty:hidden">
              {error && <p className="text-sm text-bad">{error}</p>}
            </div>
          </div>
        )}
      </form>

      <section aria-labelledby="preview" className="min-w-0">
        <div className="xl:sticky xl:top-6">
          <h2 id="preview" className="text-lg font-semibold">
            Preview
          </h2>
          <div className="mt-3 flex flex-wrap gap-4">
            <Choice legend="Show as" name="view" options={VIEWS} value={view} onChange={setView} />
            <Choice
              legend="Reader"
              name="reader"
              options={{ named: "Ben Hartley", nameless: "Someone with no name" }}
              value={reader}
              onChange={setReader}
            />
          </div>
          <p className="mt-4 text-sm break-words">
            <span className="text-muted">Subject:</span> {email.subject || "(none yet)"}
          </p>
          {view === "text" ? (
            <pre
              tabIndex={0}
              aria-label="Plain text version"
              className="mt-2 max-h-[36rem] overflow-auto rounded-md border border-line bg-surface p-4 font-mono text-sm break-words whitespace-pre-wrap"
            >
              {email.text}
            </pre>
          ) : (
            <div tabIndex={0} role="region" aria-label="Email preview" className="mt-2 overflow-x-auto border border-line">
              {/* The empty sandbox turns off scripts, forms and links inside the preview. */}
              <iframe
                title="Preview of the email"
                sandbox=""
                srcDoc={email.html}
                className="h-[36rem] bg-surface"
                style={{ width: view === "phone" ? 326 : 640 }}
              />
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

function Field({ id, label, help, children }: { id: string; label: string; help?: string; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-semibold">
        {label}
      </label>
      {children}
      {help && (
        <p id={`${id}-help`} className="mt-1 text-sm text-muted">
          {help}
        </p>
      )}
    </div>
  );
}

type ChoiceProps<T extends string> = {
  legend: string;
  name: string;
  options: Record<T, string>;
  value: T;
  onChange: (value: T) => void;
};

function Choice<T extends string>({ legend, name, options, value, onChange }: ChoiceProps<T>) {
  return (
    <div>
      <label htmlFor={name} className="mb-1 block text-sm font-semibold">
        {legend}
      </label>
      <select id={name} value={value} onChange={(e) => onChange(e.target.value as T)} className={fieldStyles}>
        {(Object.keys(options) as T[]).map((option) => (
          <option key={option} value={option}>
            {options[option]}
          </option>
        ))}
      </select>
    </div>
  );
}

function BlockFields({ id, block, onChange }: { id: string; block: Block; onChange: (block: Block) => void }) {
  switch (block.type) {
    case "heading":
      return (
        <Field id={id} label="Heading text">
          <input
            id={id}
            maxLength={200}
            value={block.text}
            onChange={(e) => onChange({ ...block, text: e.target.value })}
            className={fieldStyles}
          />
        </Field>
      );
    case "text":
      return (
        <Field id={id} label="Text" help="Leave a blank line to start a new paragraph.">
          <textarea
            id={id}
            rows={5}
            maxLength={5000}
            value={block.text}
            aria-describedby={`${id}-help`}
            onChange={(e) => onChange({ ...block, text: e.target.value })}
            className={fieldStyles}
          />
        </Field>
      );
    case "image":
      return (
        <div className="space-y-4">
          <Field id={id} label="Image address" help="The web address of an image you're allowed to use. It must start with https://">
            <input
              id={id}
              type="url"
              maxLength={2000}
              value={block.url}
              aria-describedby={`${id}-help`}
              onChange={(e) => onChange({ ...block, url: e.target.value })}
              className={fieldStyles}
            />
          </Field>
          {!block.decorative && (
            <Field id={`${id}-alt`} label="Description" help="What someone would miss if they couldn't see it.">
              <input
                id={`${id}-alt`}
                maxLength={300}
                value={block.alt}
                aria-describedby={`${id}-alt-help`}
                onChange={(e) => onChange({ ...block, alt: e.target.value })}
                className={fieldStyles}
              />
            </Field>
          )}
          <label className="flex min-h-11 items-center gap-3 text-sm">
            <input
              type="checkbox"
              checked={block.decorative}
              onChange={(e) => onChange({ ...block, decorative: e.target.checked })}
              className="size-5 accent-accent"
            />
            This image is only decoration
          </label>
        </div>
      );
    case "button":
      return (
        <div className="space-y-4">
          <Field id={id} label="Button text" help={'Say where it goes, such as "See the schedule".'}>
            <input
              id={id}
              maxLength={100}
              value={block.label}
              aria-describedby={`${id}-help`}
              onChange={(e) => onChange({ ...block, label: e.target.value })}
              className={fieldStyles}
            />
          </Field>
          <Field id={`${id}-url`} label="Link" help="It must start with https://">
            <input
              id={`${id}-url`}
              type="url"
              maxLength={2000}
              value={block.url}
              aria-describedby={`${id}-url-help`}
              onChange={(e) => onChange({ ...block, url: e.target.value })}
              className={fieldStyles}
            />
          </Field>
        </div>
      );
    case "divider":
      return <p className="text-sm text-muted">A thin line between sections.</p>;
  }
}
