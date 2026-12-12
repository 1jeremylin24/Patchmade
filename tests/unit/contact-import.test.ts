import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { decodeFile, guessColumns, parseCsv, reviewRows, summarize, toCsv, type Review } from "@/lib/contact-import";
import { MESSY_CONTACTS } from "@/lib/sample-contacts";

const bytes = (text: string) => new TextEncoder().encode(text);

function review(csv: string, options: { demo?: boolean; fixes?: Record<number, string> } = {}): Review {
  const parsed = parseCsv(decodeFile(bytes(csv)));
  return reviewRows(parsed.rows, guessColumns(parsed), { demo: false, ...options });
}
const kinds = (r: Review) => r.problems.map((p) => [p.row, p.kind, p.suggestion]);

describe("reading the file", () => {
  test("explains files it cannot read", () => {
    expect(() => decodeFile(bytes(""))).toThrow(/empty/);
    expect(() => decodeFile(new Uint8Array(500 * 1024 + 1).fill(65))).toThrow(/larger than 500 KB/);
    expect(() => decodeFile(new Uint8Array([0x50, 0x4b, 3, 4]))).toThrow(/Excel workbook/);
    expect(() => decodeFile(new Uint8Array([65, 0, 1]))).toThrow(/isn't a text file/);
    expect(() => parseCsv(" \n\n")).toThrow(/empty/);
    expect(() => parseCsv("email,name\n")).toThrow(/no contacts/);
    expect(() => parseCsv('email,name\na@b.com,"Ann\nc@d.com,Cy')).toThrow(/never closed/);
    expect(() => parseCsv(`email\n${"a@b.com\n".repeat(2001)}`)).toThrow(/2,001 contacts/);
  });

  test("handles UTF-8 with a byte mark, UTF-16 and older Excel files", () => {
    expect(review("﻿email,first name\nzoe@b.com,Zoë").ready[0]?.first_name).toBe("Zoë");
    const utf16 = new Uint8Array([0xff, 0xfe, ...Array.from("email\nzoë@b.com").flatMap((c) => [c.charCodeAt(0) & 255, c.charCodeAt(0) >> 8])]);
    expect(decodeFile(utf16)).toContain("zoë@b.com");
    expect(decodeFile(new Uint8Array([90, 111, 0xeb]))).toBe("Zoë");
  });

  test("handles quotes, commas, line breaks, semicolons and other alphabets", () => {
    expect(review('email,first name\na@b.com,"Ann ""Annie"", Jr"').ready[0]?.first_name).toBe('Ann "Annie", Jr');
    expect(review("email;first name\na@b.com;Åsa\nc@d.com;محمد").ready.map((r) => r.first_name)).toEqual(["Åsa", "محمد"]);
    expect(review('email,first name\r\n"a@b.com","Two\nlines"\r\n').ready[0]?.first_name).toBe("Two\nlines");
  });

  test("row numbers match the spreadsheet, even with blank rows", () => {
    expect(kinds(review("email\n\na@b.com\n\nnope"))).toEqual([[5, "invalid", undefined]]);
  });

  test("finds columns by name, by content, and without a header row", () => {
    expect(guessColumns(parseCsv("Last Name,E-mail Address,First Name\nx,a@b.com,y"))).toEqual({ email: 1, firstName: 2, lastName: 0 });
    expect(guessColumns(parseCsv("who,reach\nAnn,a@b.com")).email).toBe(1);
    expect(guessColumns(parseCsv("who\nAnn")).email).toBe(-1);
    expect(review("a@b.com\nc@d.com").ready).toHaveLength(2);
  });
});

describe("checking each row", () => {
  test("names the problem and suggests a fix without applying it", () => {
    const result = review(
      "email\nbob@\nbob@gmial.com\nbob@site.con\nBob <bob@site.com>\nbob@site,com\nbob @site.com\n.bob@site.com\nbo..b@site.com\nbob@site",
    );
    expect(result.ready).toEqual([]);
    expect(kinds(result)).toEqual([
      [2, "invalid", undefined],
      [3, "mistyped", "bob@gmail.com"],
      [4, "mistyped", "bob@site.com"],
      [5, "mistyped", "bob@site.com"],
      // Papaparse splits this row on the comma, leaving half an address.
      [6, "invalid", undefined],
      [7, "mistyped", "bob@site.com"],
      [8, "invalid", undefined],
      [9, "invalid", undefined],
      [10, "invalid", undefined],
    ]);
  });

  test("accepts unusual but real addresses", () => {
    const emails = ["o'brien@b.co.uk", "a+tag@b.com", "x@sub.domain.museum", "josé@b.com", "a_b-c@b-d.io"];
    expect(review(`email\n${emails.join("\n")}`).ready.map((r) => r.email)).toEqual(emails);
  });

  test("keeps the first of repeated addresses, ignoring capitals", () => {
    const result = review("email,first name\nAnn@B.com,Ann\nann@b.com,Annie");
    expect(result.ready).toEqual([{ row: 2, email: "ann@b.com", first_name: "Ann", last_name: "" }]);
    expect(kinds(result)).toEqual([[3, "duplicate", undefined]]);
  });

  test("an accepted fix is checked again", () => {
    const csv = "email\nann@b.com\nann@b.con\nzed@b.con";
    const result = review(csv, { fixes: { 3: "ann@b.com", 4: "zed@b.com" } });
    expect(result.ready.map((r) => r.row)).toEqual([2, 4]);
    expect(kinds(result)).toEqual([[3, "duplicate", undefined]]);
  });

  test("missing emails and very long names", () => {
    expect(kinds(review(`email,first name\n,Ann\na@b.com,${"x".repeat(101)}`))).toEqual([
      [2, "missing", undefined],
      [3, "long_name", undefined],
    ]);
  });

  test("the demo refuses anything that could be a real person", () => {
    const result = review(
      "email\na@example.com\nb@team.example.org\nc@example.con\nd@gmail.com\ne@gmial.com\nf@notexample.com\ng@example.com.evil.com",
      { demo: true },
    );
    expect(result.ready.map((r) => r.email)).toEqual(["a@example.com", "b@team.example.org"]);
    expect(kinds(result)).toEqual([
      [4, "mistyped", "c@example.com"],
      [5, "not_allowed", undefined],
      [6, "not_allowed", undefined],
      [7, "not_allowed", undefined],
      [8, "not_allowed", undefined],
    ]);
  });
});

test("the summary reads as a sentence", () => {
  const result = review("email\na@b.com\nc@d.com\ne@f.con\n,\nnope\na@b.com");
  expect(summarize(result, 1)).toBe(
    "1 ready, 1 looks mistyped, 1 unsubscribed or blocked and will stay off, 1 isn't a complete address, 1 is a repeat.",
  );
});

test("exports cannot run as spreadsheet formulas", () => {
  const csv = toCsv(["email", "name"], [["a@b.com", "=1+1"], ["c@d.com", "+1"], ["@x", "-2"], ["e@f.com", "Plain, name"]]);
  expect(csv).toBe("﻿email,name\r\na@b.com,'=1+1\r\nc@d.com,'+1\r\n'@x,'-2\r\ne@f.com,\"Plain, name\"\r\n");
});

test("the sample files show what they promise", () => {
  const sample = (name: string) => review(readFileSync(`public/samples/${name}`, "utf8"), { demo: true });
  expect(sample("tidy-contacts.csv")).toMatchObject({ problems: [] });
  const messy = sample("messy-contacts.csv");
  expect(messy.ready.map((r) => r.email)).toContain("ivan.petrov@example.com"); // blocked in the demo workspace
  expect(new Set(messy.problems.map((p) => p.kind))).toEqual(new Set(["missing", "mistyped", "invalid", "duplicate"]));
});

test("the home page shows the same sample people can download", () => {
  const file = readFileSync("public/samples/messy-contacts.csv", "utf8");
  expect(MESSY_CONTACTS).toBe(file.replaceAll("\r\n", "\n"));
});
