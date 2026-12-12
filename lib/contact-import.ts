import Papa from "papaparse";

// Reads a CSV and explains every row it can't use. Runs in the browser, so rows that are refused
// never leave the visitor's computer. The database checks everything again when the rest is saved.

export const MAX_FILE_BYTES = 500 * 1024;
export const MAX_ROWS = 2000;
const MAX_NAME_LENGTH = 100;

export type CsvRow = { row: number; cells: string[] }; // row = the line number people see in a spreadsheet
export type ParsedCsv = { headers: string[]; rows: CsvRow[] };
export type Columns = { email: number; firstName: number | null; lastName: number | null };
export type ReadyContact = { row: number; email: string; first_name: string; last_name: string };
export type ProblemKind = "missing" | "mistyped" | "invalid" | "duplicate" | "not_allowed" | "long_name";
export type Problem = { row: number; kind: ProblemKind; value: string; message: string; suggestion?: string };
export type Review = { ready: ReadyContact[]; problems: Problem[] };

/** An error whose message is written for the person importing, not for a developer. */
export class ImportError extends Error {}

export function decodeFile(bytes: Uint8Array): string {
  if (bytes.length === 0) throw new ImportError("This file is empty. Choose a CSV with at least one contact.");
  if (bytes.length > MAX_FILE_BYTES) {
    throw new ImportError("This file is larger than 500 KB. Split it into smaller files and import them one at a time.");
  }
  // Excel workbooks are zip files, which start with "PK".
  if (bytes[0] === 0x50 && bytes[1] === 0x4b) {
    throw new ImportError("This looks like an Excel workbook. In Excel, choose File > Save As > CSV UTF-8, then import that file.");
  }
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return new TextDecoder("utf-16le").decode(bytes);
  if (bytes[0] === 0xfe && bytes[1] === 0xff) return new TextDecoder("utf-16be").decode(bytes);
  if (bytes.includes(0)) throw new ImportError("This isn't a text file. Export your contacts as CSV and try again.");
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    // Older versions of Excel save accented letters this way.
    return new TextDecoder("windows-1252").decode(bytes);
  }
}

export function parseCsv(text: string): ParsedCsv {
  const { data, errors } = Papa.parse<string[]>(text, { skipEmptyLines: false });
  const quoteError = errors.find((e) => e.type === "Quotes");
  if (quoteError) {
    throw new ImportError(
      `Row ${(quoteError.row ?? 0) + 1} has a quotation mark that is never closed, so the rest of the file can't be read. Fix that row and try again.`,
    );
  }

  const filled = data
    .map((cells, i) => ({ row: i + 1, cells: cells.map((cell) => cell.trim()) }))
    .filter(({ cells }) => cells.some((cell) => cell !== ""));
  const first = filled[0];
  if (!first) throw new ImportError("This file is empty. Choose a CSV with at least one contact.");

  // Some files have no header row. If the first row already holds an address, treat it as a contact.
  const hasHeader = !first.cells.some((cell) => cell.includes("@"));
  const rows = hasHeader ? filled.slice(1) : filled;
  if (rows.length === 0) throw new ImportError("This file has column names but no contacts under them.");
  if (rows.length > MAX_ROWS) {
    throw new ImportError(
      `This file has ${rows.length.toLocaleString("en-US")} contacts. The limit is 2,000 at a time, so split it into smaller files.`,
    );
  }

  const width = Math.max(first.cells.length, ...rows.map(({ cells }) => cells.length));
  const headers = Array.from({ length: width }, (_, i) => (hasHeader && first.cells[i]) || `Column ${i + 1}`);
  return { headers, rows };
}

/** Best guess at which column is which. Returns email: -1 when no column looks right. */
export function guessColumns({ headers, rows }: ParsedCsv): Columns {
  const names = headers.map((header) => header.toLowerCase().replace(/[^a-z]/g, ""));
  const find = (...options: string[]): number | null => {
    const index = names.findIndex((name) => options.includes(name));
    return index === -1 ? null : index;
  };
  const sample = rows.slice(0, 50);
  const addressesIn = (column: number): number => sample.filter(({ cells }) => cells[column]?.includes("@")).length;
  const counts = headers.map((_, i) => addressesIn(i));
  const mostAddresses = Math.max(...counts);

  const email = find("email", "emailaddress", "mail", "emails") ?? (mostAddresses > 0 ? counts.indexOf(mostAddresses) : -1);
  const firstName = find("firstname", "first", "givenname", "fname", "name", "fullname", "contactname");
  return { email, firstName, lastName: find("lastname", "last", "surname", "familyname", "lname") };
}

const EMAIL =
  /^[^\s@"(),:;<>[\]\\]+@(?:[\p{L}\p{N}](?:[\p{L}\p{N}-]*[\p{L}\p{N}])?\.)+\p{L}[\p{L}\p{N}-]*[\p{L}\p{N}]$/u;

function isEmail(value: string): boolean {
  const name = value.split("@")[0] ?? "";
  return EMAIL.test(value) && value.length <= 254 && !name.startsWith(".") && !name.endsWith(".") && !name.includes("..");
}

const MISTYPED_DOMAINS: Record<string, string> = {
  "gmial.com": "gmail.com", "gmai.com": "gmail.com", "gmal.com": "gmail.com", "gnail.com": "gmail.com",
  "gamil.com": "gmail.com", "gmail.co": "gmail.com", "hotmial.com": "hotmail.com", "hotmal.com": "hotmail.com",
  "yaho.com": "yahoo.com", "yahooo.com": "yahoo.com", "outlok.com": "outlook.com", "outloo.com": "outlook.com",
  "iclod.com": "icloud.com", "icloud.co": "icloud.com", "exmaple.com": "example.com", "examlpe.com": "example.com",
};
// None of these endings exist, so they can only be slips.
const MISTYPED_ENDINGS: Record<string, string> = {
  con: "com", comm: "com", cmo: "com", ocm: "com", ogr: "org", orgg: "org", nte: "net", nett: "net",
};

function suggestDomain(email: string): string | undefined {
  const [name, domain = ""] = email.split("@");
  if (MISTYPED_DOMAINS[domain]) return `${name}@${MISTYPED_DOMAINS[domain]}`;
  const dot = domain.lastIndexOf(".");
  const ending = MISTYPED_ENDINGS[domain.slice(dot + 1)];
  return ending ? `${name}@${domain.slice(0, dot + 1)}${ending}` : undefined;
}

/** Tries small repairs on something that isn't an address: "Ben <ben@x.com>", "ben@x,com", "ben @x.com". */
function suggestRepair(value: string): string | undefined {
  const inBrackets = value.match(/<([^<>]+)>/)?.[1] ?? value;
  const repaired = inBrackets.replace(/^mailto:/, "").replace(/\s+/g, "").replace(/,/g, ".").replace(/[.;]+$/, "");
  if (!isEmail(repaired)) return undefined;
  return suggestDomain(repaired) ?? repaired;
}

// Reserved for documentation, so they can never belong to a real person.
const isTestAddress = (email: string): boolean => /@([a-z0-9-]+\.)*example\.(com|org|net)$/.test(email);

/**
 * Sorts rows into ready and not ready. `fixes` holds corrections the person accepted, by row number.
 * Nothing is ever corrected without being asked, because a wrong guess would email a stranger.
 */
export function reviewRows(
  rows: CsvRow[],
  columns: Columns,
  { demo, fixes = {} }: { demo: boolean; fixes?: Record<number, string> },
): Review {
  const ready: ReadyContact[] = [];
  const problems: Problem[] = [];
  const firstSeen = new Map<string, number>();

  for (const { row, cells } of rows) {
    const value = fixes[row] ?? cells[columns.email] ?? "";
    const email = value.toLowerCase();
    const first_name = columns.firstName === null ? "" : (cells[columns.firstName] ?? "");
    const last_name = columns.lastName === null ? "" : (cells[columns.lastName] ?? "");
    const report = (kind: ProblemKind, message: string, suggestion?: string): void => {
      problems.push({ row, kind, value, message, ...(suggestion ? { suggestion } : {}) });
    };

    if (!email) {
      report("missing", "There is no email address in this row.");
      continue;
    }
    const valid = isEmail(email);
    const suggestion = valid ? suggestDomain(email) : suggestRepair(email);
    if (!valid && !suggestion) {
      report("invalid", `"${value}" is not a complete email address.`);
      continue;
    }
    if (demo && !isTestAddress(suggestion ?? email)) {
      report("not_allowed", `"${value}" could belong to a real person. This demo only accepts example.com, example.org and example.net.`);
      continue;
    }
    if (suggestion) {
      report("mistyped", `"${value}" looks mistyped.`, suggestion);
      continue;
    }
    if (first_name.length > MAX_NAME_LENGTH || last_name.length > MAX_NAME_LENGTH) {
      report("long_name", "The name is longer than 100 characters. Check that the right column is selected.");
      continue;
    }
    const earlier = firstSeen.get(email);
    if (earlier !== undefined) {
      report("duplicate", `${email} is already in row ${earlier}. We'll keep that one.`);
      continue;
    }
    firstSeen.set(email, row);
    ready.push({ row, email, first_name, last_name });
  }
  return { ready, problems };
}

const SUMMARY: [ProblemKind, (n: number) => string][] = [
  ["mistyped", (n) => `${n} ${n === 1 ? "looks" : "look"} mistyped`],
  ["missing", (n) => `${n} ${n === 1 ? "has" : "have"} no email`],
  ["invalid", (n) => `${n} ${n === 1 ? "isn't a complete address" : "aren't complete addresses"}`],
  ["duplicate", (n) => `${n} ${n === 1 ? "is a repeat" : "are repeats"}`],
  ["long_name", (n) => `${n} ${n === 1 ? "has a name that is" : "have names that are"} too long`],
  ["not_allowed", (n) => `${n} ${n === 1 ? "isn't a test address" : "aren't test addresses"}`],
];

/** One plain sentence, such as "412 ready, 9 look mistyped, 14 unsubscribed or blocked and will stay off." */
export function summarize(review: Review, blocked: number): string {
  const parts = [`${review.ready.length - blocked} ready`];
  for (const [kind, describe] of SUMMARY) {
    const count = review.problems.filter((problem) => problem.kind === kind).length;
    if (count > 0) parts.push(describe(count));
    if (kind === "mistyped" && blocked > 0) parts.push(`${blocked} unsubscribed or blocked and will stay off`);
  }
  return `${parts.join(", ")}.`;
}

/** Makes a CSV. Cells a spreadsheet would run as a formula get a leading apostrophe so they stay text. */
export function toCsv(headers: string[], rows: string[][]): string {
  const safe = rows.map((cells) => cells.map((cell) => (/^[=+\-@\t\r]/.test(cell) ? `'${cell}` : cell)));
  // The first character tells Excel the file is UTF-8, so accented names open correctly.
  return `﻿${Papa.unparse([headers, ...safe])}\r\n`;
}
