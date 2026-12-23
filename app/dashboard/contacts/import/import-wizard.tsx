"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { ErrorNote } from "@/components/notice";
import { Button, buttonStyles, fieldStyles } from "@/components/button";
import { CONSENT_SOURCES } from "@/lib/consent";
import {
  decodeFile,
  guessColumns,
  ImportError,
  MAX_FILE_BYTES,
  parseCsv,
  reviewRows,
  summarize,
  type Columns,
  type ParsedCsv,
} from "@/lib/contact-import";
import { checkImport, importContacts, type ImportCheck, type ImportInput, type ImportResult } from "../actions";

type Step = "file" | "columns" | "review" | "done";
const TITLES: Record<Step, string> = {
  file: "Step 1 of 3: Choose a file",
  columns: "Step 2 of 3: Match the columns",
  review: "Step 3 of 3: Review and import",
  done: "Import finished",
};
const PROBLEMS_SHOWN = 20;
const OFFLINE = "We couldn't reach Patchmade. Check your connection and try again. Nothing was saved.";

export function ImportWizard({ demo, lists }: { demo: boolean; lists: string[] }) {
  const [step, setStep] = useState<Step>("file");
  const [fileName, setFileName] = useState("");
  const [csv, setCsv] = useState<ParsedCsv | null>(null);
  const [columns, setColumns] = useState<Columns>({ email: -1, firstName: null, lastName: null });
  const [fixes, setFixes] = useState<Record<number, string>>({});
  const [check, setCheck] = useState<ImportCheck>({ blocked: [], existing: [] });
  const [showAll, setShowAll] = useState(false);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const [dragging, setDragging] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const firstRender = useRef(true);
  const fileInput = useRef<HTMLInputElement>(null);

  // Each step replaces the last one, so move focus there. Otherwise screen reader and
  // keyboard users are left on a button that no longer exists.
  useEffect(() => {
    if (firstRender.current) firstRender.current = false;
    else heading.current?.focus();
  }, [step]);

  // On a slow connection someone can choose a file before this code has loaded, and the browser
  // doesn't tell us about it again. Replay the choice so it isn't lost.
  useEffect(() => {
    const input = fileInput.current;
    if (input?.files?.length) input.dispatchEvent(new Event("change", { bubbles: true }));
  }, []);

  const review = useMemo(
    () => (csv && columns.email >= 0 ? reviewRows(csv.rows, columns, { demo, fixes }) : { ready: [], problems: [] }),
    [csv, columns, demo, fixes],
  );
  const blocked = useMemo(() => {
    const addresses = new Set(check.blocked);
    return review.ready.filter((contact) => addresses.has(contact.email));
  }, [review, check]);
  const existing = useMemo(() => {
    const addresses = new Set(check.existing);
    return review.ready.filter((contact) => addresses.has(contact.email)).length;
  }, [review, check]);
  const importable = review.ready.length - blocked.length;

  async function chooseFile(file: File | undefined): Promise<void> {
    if (!file) return;
    setError("");
    try {
      // Read one byte past the limit at most, so a huge file can't freeze the page.
      const bytes = new Uint8Array(await file.slice(0, MAX_FILE_BYTES + 1).arrayBuffer());
      const parsed = parseCsv(decodeFile(bytes));
      setCsv(parsed);
      setColumns(guessColumns(parsed));
      setFileName(file.name);
      setFixes({});
      setStep("columns");
    } catch (err) {
      setError(err instanceof ImportError ? err.message : "We couldn't read that file. Export it as CSV and try again.");
    }
  }

  /** Lets someone try the import without downloading a file and finding it again. */
  async function loadSample(name: string): Promise<void> {
    setError("");
    try {
      const response = await fetch(`/samples/${name}`);
      if (!response.ok) throw new Error(`The sample answered ${response.status}`);
      await chooseFile(new File([await response.blob()], name, { type: "text/csv" }));
    } catch {
      setError("We couldn't load the sample. Check your connection and try again.");
    }
  }

  function compare(nextFixes: Record<number, string>, then: () => void): void {
    if (!csv) return;
    setError("");
    const { ready } = reviewRows(csv.rows, columns, { demo, fixes: nextFixes });
    startTransition(async () => {
      try {
        const response = await checkImport(ready.map((contact) => contact.email));
        if (!response.ok) return setError(response.error);
        setCheck(response.data);
        then();
      } catch {
        setError(OFFLINE);
      }
    });
  }

  function acceptFix(row: number, suggestion: string): void {
    const next = { ...fixes, [row]: suggestion };
    // The corrected address might be blocked, so ask again before counting it as ready.
    compare(next, () => {
      setFixes(next);
      heading.current?.focus();
    });
  }

  function save(form: FormData): void {
    setError("");
    const off = new Set(check.blocked);
    const input: ImportInput = {
      listName: String(form.get("listName") ?? ""),
      consentSource: String(form.get("consentSource") ?? "") as ImportInput["consentSource"],
      consentNote: String(form.get("consentNote") ?? ""),
      contacts: review.ready
        .filter((contact) => !off.has(contact.email))
        .map(({ email, first_name, last_name }) => ({ email, first_name, last_name })),
    };
    startTransition(async () => {
      try {
        const response = await importContacts(input);
        if (!response.ok) return setError(response.error);
        setResult(response.data);
        setStep("done");
      } catch {
        setError(OFFLINE);
      }
    });
  }

  const columnPicker = (key: keyof Columns, label: string, optional: boolean) => (
    <div>
      <label htmlFor={key} className="font-semibold">
        {label}
      </label>
      <select
        id={key}
        className={`${fieldStyles} mt-1`}
        value={columns[key] ?? ""}
        onChange={(e) => {
          const value = e.target.value === "" ? null : Number(e.target.value);
          setColumns({ ...columns, [key]: key === "email" ? (value ?? -1) : value });
        }}
      >
        {optional ? <option value="">Not in this file</option> : <option value={-1}>Choose a column</option>}
        {csv?.headers.map((header, i) => (
          <option key={i} value={i}>
            {header}
          </option>
        ))}
      </select>
      <p className="mt-1 truncate text-sm text-muted">
        {columns[key] !== null && columns[key] >= 0
          ? `For example: ${csv?.rows[0]?.cells[columns[key]] || "(blank)"}`
          : " "}
      </p>
    </div>
  );

  const shownProblems = showAll ? review.problems : review.problems.slice(0, PROBLEMS_SHOWN);

  return (
    <section aria-labelledby="step-heading" className="max-w-2xl">
      <h2 id="step-heading" ref={heading} tabIndex={-1} className="text-2xl font-bold outline-none">
        {TITLES[step]}
      </h2>
      <div role="alert">
        {error && <ErrorNote>{error}</ErrorNote>}
      </div>

      {step === "file" && (
        <div className="mt-4 space-y-6">
          <div
            onDragOver={(e) => {
              e.preventDefault(); // without this the browser opens the file instead
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              void chooseFile(e.dataTransfer.files[0]);
            }}
            className={`rounded-xl border-2 border-dashed p-5 transition-colors duration-150 sm:p-8 ${
              dragging ? "border-ink bg-accent-soft" : "border-ink/35"
            }`}
          >
            <label htmlFor="file" className="font-semibold">
              CSV file
            </label>
            <input
              id="file"
              ref={fileInput}
              type="file"
              accept=".csv,text/csv,text/plain"
              aria-describedby="file-help"
              onChange={(e) => {
                void chooseFile(e.target.files?.[0]);
                e.target.value = ""; // lets someone fix the file and choose it again
              }}
              className={`${fieldStyles} mt-1 file:mr-4 file:rounded file:border-0 file:bg-ink file:px-3 file:py-1.5 file:text-sm file:font-semibold file:text-white`}
            />
            <p id="file-help" className="mt-2 text-sm text-muted">
              <span className="pointer-coarse:hidden">Or drop a file here. </span>Up to 2,000 contacts and 500 KB. Your file stays on your device until you press Import.
            </p>
          </div>
          {demo && (
            <div className="rounded-xl bg-wash p-5 sm:p-8">
              <h3 className="text-xl font-bold">No file? Use ours</h3>
              <div className="mt-4 flex flex-wrap gap-3">
                <Button onClick={() => void loadSample("messy-contacts.csv")}>Try the messy list</Button>
                <Button kind="secondary" onClick={() => void loadSample("tidy-contacts.csv")}>
                  Try the tidy list
                </Button>
              </div>
              <p className="mt-5 wrap-anywhere">
                This demo only accepts test addresses, such as name@example.com. Please don&apos;t use real
                people&apos;s details.
              </p>
              <p className="mt-2 text-sm text-muted">
                You can also download the{" "}
                <a className="text-accent-ink underline" href="/samples/messy-contacts.csv" download>
                  messy contacts
                </a>{" "}
                and{" "}
                <a className="text-accent-ink underline" href="/samples/tidy-contacts.csv" download>
                  tidy contacts
                </a>{" "}
                files.
              </p>
            </div>
          )}
        </div>
      )}

      {step === "columns" && csv && (
        <div className="mt-4">
          <p className="break-words text-sm text-muted">
            {fileName} has {csv.rows.length.toLocaleString("en-US")} {csv.rows.length === 1 ? "row" : "rows"}. Check that
            we matched the columns correctly.
          </p>
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
            {columnPicker("email", "Email address", false)}
            {columnPicker("firstName", "First name", true)}
            {columnPicker("lastName", "Last name", true)}
          </div>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button
              disabled={pending}
              onClick={() =>
                columns.email < 0
                  ? setError("Choose the column that holds email addresses.")
                  : compare(fixes, () => setStep("review"))
              }
            >
              {pending ? "Checking..." : "Check contacts"}
            </Button>
            <Button kind="secondary" disabled={pending} onClick={() => setStep("file")}>
              Choose another file
            </Button>
          </div>
        </div>
      )}

      {step === "review" && (
        <div className="mt-4">
          <p role="status" className="font-display text-3xl leading-tight font-bold tracking-tight">
            {summarize(review, blocked.length)}
          </p>
          {/* The sentence above, as a picture: ready, staying off, and skipped. */}
          <div aria-hidden="true" className="mt-4 flex h-4 gap-0.5 overflow-hidden rounded-full">
            {importable > 0 && <span className="bg-ok transition-[flex-grow] duration-300" style={{ flexGrow: importable }} />}
            {blocked.length > 0 && <span className="bg-ink/40" style={{ flexGrow: blocked.length }} />}
            {review.problems.length > 0 && (
              <span className="bg-mark transition-[flex-grow] duration-300" style={{ flexGrow: review.problems.length }} />
            )}
          </div>
          {existing > 0 && (
            <p className="mt-2 text-sm text-muted">
              {existing} of the ready contacts {existing === 1 ? "is" : "are"} already saved. We&apos;ll add{" "}
              {existing === 1 ? "them" : "those people"} to this list and keep their details as they are.
            </p>
          )}

          {blocked.length > 0 && (
            <details className="mt-6 border-t border-line pt-4 text-sm">
              <summary className="cursor-pointer font-semibold">Staying off your list ({blocked.length})</summary>
              <ul className="mt-2 space-y-1 text-muted">
                {blocked.map((contact) => (
                  <li key={contact.row} className="break-all">
                    Row {contact.row}: {contact.email}
                  </li>
                ))}
              </ul>
            </details>
          )}

          {review.problems.length > 0 && (
            <div className="mt-6 border-t border-line pt-4">
              <h3 className="font-semibold">Rows we&apos;ll skip ({review.problems.length})</h3>
              <ul className="mt-2 divide-y divide-line">
                {shownProblems.map((problem) => (
                  <li key={problem.row} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3">
                    <span className="min-w-0 break-words">
                      <span className="mr-2 text-muted tabular-nums">Row {problem.row}</span>
                      <span className={problem.suggestion ? "marked" : undefined}>{problem.message}</span>
                    </span>
                    {problem.suggestion && (
                      <Button
                        kind="secondary"
                        disabled={pending}
                        onClick={() => acceptFix(problem.row, problem.suggestion ?? "")}
                      >
                        <span className="break-all">Change to {problem.suggestion}</span>
                      </Button>
                    )}
                  </li>
                ))}
              </ul>
              {review.problems.length > shownProblems.length && (
                <Button kind="secondary" onClick={() => setShowAll(true)}>
                  Show all {review.problems.length} rows
                </Button>
              )}
            </div>
          )}

          {importable > 0 ? (
            <form
              // Not action={save}: React would clear the fields after an error.
              onSubmit={(e) => {
                e.preventDefault();
                save(new FormData(e.currentTarget));
              }}
              className="mt-6 space-y-5 border-t border-line pt-6">
              <div>
                <label htmlFor="listName" className="font-semibold">
                  Add them to list
                </label>
                <input
                  id="listName"
                  name="listName"
                  list="existing-lists"
                  required
                  maxLength={100}
                  autoComplete="off"
                  defaultValue={demo ? "Spring volunteers" : ""} // one less thing to type on a phone
                  aria-describedby="list-help"
                  className={`${fieldStyles} mt-1`}
                />
                <datalist id="existing-lists">
                  {lists.map((name) => (
                    <option key={name} value={name} />
                  ))}
                </datalist>
                <p id="list-help" className="mt-1 text-sm text-muted">
                  Type a new name, or pick a list you already have.
                </p>
              </div>
              <div>
                <label htmlFor="consentSource" className="font-semibold">
                  How did these people agree to get your email?
                </label>
                <select id="consentSource" name="consentSource" required defaultValue="" className={`${fieldStyles} mt-1`}>
                  <option value="" disabled>
                    Choose one
                  </option>
                  {Object.entries(CONSENT_SOURCES).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
                <p className="mt-1 text-sm text-muted">
                  We save this with each contact, so you can answer anyone who asks. Bought or copied lists aren&apos;t
                  allowed.
                </p>
              </div>
              <div>
                <label htmlFor="consentNote" className="font-semibold">
                  When or where? <span className="font-normal text-muted">(optional)</span>
                </label>
                <input
                  id="consentNote"
                  name="consentNote"
                  maxLength={300}
                  autoComplete="off"
                  className={`${fieldStyles} mt-1`}
                />
              </div>
              <div className="flex flex-wrap gap-3">
                <Button type="submit" disabled={pending}>
                  {pending ? "Working..." : `Import ${importable} ${importable === 1 ? "contact" : "contacts"}`}
                </Button>
                <Button kind="secondary" disabled={pending} onClick={() => setStep("columns")}>
                  Back
                </Button>
              </div>
            </form>
          ) : (
            <div className="mt-6 border-t border-line pt-6">
              <p className="text-sm">There&apos;s nobody to import yet. Accept a correction above, or fix the file.</p>
              <div className="mt-4">
                <Button kind="secondary" onClick={() => setStep("file")}>
                  Choose another file
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      {step === "done" && result && (
        <div className="swap-in mt-4 rounded-xl bg-accent-soft p-6 sm:p-8">
          <p className="font-display text-[min(2.25rem,12.5vw)] leading-tight font-bold tracking-tight sm:text-5xl">
            {result.added} new {result.added === 1 ? "contact" : "contacts"} added
            {result.already_saved > 0 && `, ${result.already_saved} already saved`}
            {result.blocked > 0 && `, ${result.blocked} kept off`}.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href={`/dashboard/contacts?list=${result.saved_list}`} className={buttonStyles.primary}>
              See the list
            </Link>
            <Link href="/dashboard/templates" className={buttonStyles.secondary}>
              Write to them
            </Link>
            <Button
              kind="secondary"
              onClick={() => {
                setCsv(null);
                setShowAll(false);
                setStep("file");
              }}
            >
              Import another file
            </Button>
          </div>
        </div>
      )}
    </section>
  );
}
