import { beforeAll, beforeEach, describe, expect, test } from "vitest";
import { addUser, createDatabase, queryAs } from "../support/database.mjs";

type User = { sub: string; is_anonymous: boolean };
let db: Awaited<ReturnType<typeof createDatabase>>;
let alice: User, bob: User, aliceOrg: string, bobOrg: string;

const as = (user: User | null, sql: string, params: unknown[] = []) => queryAs(db, user, sql, params);

async function workspace(user: User): Promise<string> {
  const [row] = await as(user, "select create_demo_workspace() as id");
  return String(row!.id);
}
async function openPage(user: User, org: string): Promise<string> {
  const [row] = await as(user, "select set_signup_page($1, true) as token", [org]);
  return String(row!.token);
}
const ask = async (token: string, email: string, first = "", last = ""): Promise<string> =>
  String((await as(null, "select request_signup($1, $2, $3, $4) as r", [token, email, first, last]))[0]!.r);
const waiting = (user: User, org: string) => as(user, "select * from list_signup_requests($1)", [org]);

beforeAll(async () => {
  db = await createDatabase();
}, 60_000);

beforeEach(async () => {
  await db.exec("delete from auth.users; delete from public.organizations;");
  alice = await addUser(db);
  bob = await addUser(db);
  aliceOrg = await workspace(alice);
  bobOrg = await workspace(bob);
});

describe("the sign-up page", () => {
  test("is off until someone turns it on, and the link is private to the team", async () => {
    expect((await as(alice, "select get_signup_page($1) as t", [aliceOrg]))[0]!.t).toBeNull();
    const token = await openPage(alice, aliceOrg);
    expect(token).toMatch(/^[0-9a-f-]{36}$/);
    expect((await as(alice, "select get_signup_page($1) as t", [aliceOrg]))[0]!.t).toBe(token);
    // Another company can't read it, and a visitor can't call the function at all.
    expect((await as(bob, "select get_signup_page($1) as t", [aliceOrg]))[0]!.t).toBeNull();
    await expect(as(null, "select get_signup_page($1)", [aliceOrg])).rejects.toThrow(/permission denied/);
  });

  test("turning it on twice keeps the link; a new link replaces it; turning it off closes it", async () => {
    const first = await openPage(alice, aliceOrg);
    expect(await openPage(alice, aliceOrg)).toBe(first);
    const [fresh] = await as(alice, "select set_signup_page($1, true, true) as t", [aliceOrg]);
    expect(fresh!.t).not.toBe(first);
    expect(await ask(first, "old@example.com")).toBe("closed");
    expect(await ask(String(fresh!.t), "new@example.com")).toBe("ok");
    await as(alice, "select set_signup_page($1, false)", [aliceOrg]);
    expect(await ask(String(fresh!.t), "late@example.com")).toBe("closed");
  });

  test("nobody else can switch it on or off", async () => {
    await expect(as(bob, "select set_signup_page($1, true)", [aliceOrg])).rejects.toThrow(/cannot change/);
    await expect(as(null, "select set_signup_page($1, true)", [aliceOrg])).rejects.toThrow(/permission denied/);
  });

  test("tells a visitor only the workspace's name, and only for a live link", async () => {
    const token = await openPage(alice, aliceOrg);
    const rows = await as(null, "select * from signup_page_details($1)", [token]);
    expect(rows).toHaveLength(1);
    expect(Object.keys(rows[0]!)).toEqual(["org_name"]);
    expect(await as(null, "select * from signup_page_details($1)", ["00000000-0000-4000-8000-000000000000"])).toEqual([]);
    await db.exec("update public.organizations set expires_at = now() - interval '1 minute'");
    expect(await as(null, "select * from signup_page_details($1)", [token])).toEqual([]);
    expect(await ask(token, "x@example.com")).toBe("closed");
  });
});

describe("asking to join", () => {
  test("lands in the waiting list, tidied up, and is not a contact yet", async () => {
    const token = await openPage(alice, aliceOrg);
    expect(await ask(token, "  New.Person@Example.com ", " Nia ", "Okoro")).toBe("ok");
    const rows = await waiting(alice, aliceOrg);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ email: "new.person@example.com", first_name: "Nia", last_name: "Okoro" });
    expect(await as(alice, "select * from contacts where email = 'new.person@example.com'")).toEqual([]);
  });

  test("rejects things that aren't email addresses", async () => {
    const token = await openPage(alice, aliceOrg);
    for (const bad of ["", "nope", "a@b", "two words@example.com", "x".repeat(260) + "@example.com"]) {
      expect(await ask(token, bad)).toBe("invalid");
    }
    expect(await waiting(alice, aliceOrg)).toEqual([]);
  });

  test("a practice workspace refuses real addresses", async () => {
    const token = await openPage(alice, aliceOrg);
    expect(await ask(token, "someone@gmail.com")).toBe("demo_address");
    expect(await ask(token, "someone@mail.example.org")).toBe("ok");
  });

  test("someone already here, waiting or blocked gets the same answer, and nothing changes", async () => {
    const token = await openPage(alice, aliceOrg);
    const [existing] = await as(alice, "select email from contacts limit 1");
    await db.exec(
      "insert into public.suppressions (org_id, email, reason) select id, 'gone@example.com', 'unsubscribed' from public.organizations where name = (select name from public.organizations where id = '" +
        aliceOrg +
        "')",
    );
    expect(await ask(token, "twice@example.com")).toBe("ok");
    expect(await ask(token, "twice@example.com")).toBe("ok");
    expect(await ask(token, String(existing!.email))).toBe("ok");
    expect(await ask(token, "gone@example.com")).toBe("ok");
    expect((await waiting(alice, aliceOrg)).map((r) => r.email)).toEqual(["twice@example.com"]);
  });

  test("stops at 50 people waiting, so a flood can't bury the real requests", async () => {
    const token = await openPage(alice, aliceOrg);
    for (let i = 0; i < 50; i++) expect(await ask(token, `p${i}@example.com`)).toBe("ok");
    expect(await ask(token, "late@example.com")).toBe("full");
    expect(await waiting(alice, aliceOrg)).toHaveLength(50);
    // Someone already waiting still gets "ok", not "full".
    expect(await ask(token, "p3@example.com")).toBe("ok");
  });

  test("the waiting list is private to the workspace and can't be edited directly", async () => {
    const token = await openPage(alice, aliceOrg);
    await ask(token, "private@example.com");
    expect(await waiting(bob, aliceOrg)).toEqual([]);
    expect(await as(bob, "select * from signup_requests")).toEqual([]);
    await expect(as(null, "select * from signup_requests")).rejects.toThrow(/permission denied/);
    await expect(as(alice, "insert into signup_requests (org_id, email) values ($1, 'x@example.com')", [aliceOrg])).rejects.toThrow(
      /permission denied/,
    );
    await expect(as(alice, "delete from signup_requests")).rejects.toThrow(/permission denied/);
  });
});

describe("deciding", () => {
  async function oneRequest(email = "nia@example.com"): Promise<string> {
    const token = await openPage(alice, aliceOrg);
    await ask(token, email, "Nia", "Okoro");
    return String((await waiting(alice, aliceOrg))[0]!.id);
  }
  const decide = async (user: User, org: string, id: string, yes: boolean): Promise<string> =>
    String((await as(user, "select decide_signup($1, $2, $3) as r", [org, id, yes]))[0]!.r);

  test("approving makes a contact who signed up on the form, in a Sign-ups list", async () => {
    const id = await oneRequest();
    expect(await decide(alice, aliceOrg, id, true)).toBe("approved");
    expect(await waiting(alice, aliceOrg)).toEqual([]);
    const [contact] = await as(alice, "select * from contacts where email = 'nia@example.com'");
    expect(contact).toMatchObject({ first_name: "Nia", last_name: "Okoro", consent_source: "signup_form" });
    const lists = await as(alice, "select * from list_summaries($1) where name = 'Sign-ups'", [aliceOrg]);
    expect(lists).toHaveLength(1);
    expect(Number(lists[0]!.contacts)).toBe(1);
  });

  test("approving two people reuses the same Sign-ups list", async () => {
    const token = await openPage(alice, aliceOrg);
    await ask(token, "a@example.com");
    await ask(token, "b@example.com");
    for (const r of await waiting(alice, aliceOrg)) await decide(alice, aliceOrg, String(r.id), true);
    const lists = await as(alice, "select * from list_summaries($1) where name = 'Sign-ups'", [aliceOrg]);
    expect(lists).toHaveLength(1);
    expect(Number(lists[0]!.contacts)).toBe(2);
  });

  test("declining removes the request and adds nobody", async () => {
    const id = await oneRequest();
    expect(await decide(alice, aliceOrg, id, false)).toBe("declined");
    expect(await waiting(alice, aliceOrg)).toEqual([]);
    expect(await as(alice, "select * from contacts where email = 'nia@example.com'")).toEqual([]);
  });

  test("someone on the do-not-email list is never added, even if they asked before being blocked", async () => {
    const id = await oneRequest("block.me@example.com");
    await db.exec(`insert into public.suppressions (org_id, email, reason) values ('${aliceOrg}', 'block.me@example.com', 'manual')`);
    expect(await decide(alice, aliceOrg, id, true)).toBe("blocked");
    expect(await as(alice, "select * from contacts where email = 'block.me@example.com'")).toEqual([]);
  });

  test("another company, a visitor or an unknown id changes nothing", async () => {
    const id = await oneRequest();
    expect(await decide(bob, aliceOrg, id, true)).toBe("missing");
    expect(await decide(bob, bobOrg, id, true)).toBe("missing"); // right company, someone else's request
    expect(await waiting(alice, aliceOrg)).toHaveLength(1);
    await expect(as(null, "select decide_signup($1, $2, true)", [aliceOrg, id])).rejects.toThrow(/permission denied/);
    expect(await decide(alice, aliceOrg, "00000000-0000-4000-8000-000000000000", true)).toBe("missing");
    expect(await decide(alice, aliceOrg, id, true)).toBe("approved");
    expect(await decide(alice, aliceOrg, id, true)).toBe("missing"); // already dealt with
  });
});

describe("what a visitor may call", () => {
  test("only the two sign-up functions, and nothing else added by this migration", async () => {
    const token = await openPage(alice, aliceOrg);
    for (const [fn, args] of [
      ["list_signup_requests", [aliceOrg]],
      ["get_signup_page", [aliceOrg]],
      ["set_signup_page", [aliceOrg, true, false]],
      ["decide_signup", [aliceOrg, token, true]],
    ] as const) {
      const placeholders = args.map((_, i) => `$${i + 1}`).join(", ");
      await expect(as(null, `select * from ${fn}(${placeholders})`, [...args])).rejects.toThrow(/permission denied/);
    }
  });
});
