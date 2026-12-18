import { beforeAll, beforeEach, describe, expect, test } from "vitest";
import { addUser, createDatabase, queryAs } from "../support/database.mjs";

type User = { sub: string; is_anonymous: boolean };
let db: Awaited<ReturnType<typeof createDatabase>>;
let alice: User, bob: User, aliceOrg: string, bobOrg: string;

const as = (user: User | null, sql: string, params: unknown[] = []) => queryAs(db, user, sql, params);
const importSql = "select * from import_contacts($1, $2, 'member', '', $3::jsonb)";
const people = (...emails: string[]) => JSON.stringify(emails.map((email) => ({ email })));

async function workspace(user: User): Promise<string> {
  const [row] = await as(user, "select create_demo_workspace() as id");
  return String(row!.id);
}

async function contactId(user: User, email: string): Promise<string> {
  const [row] = await as(user, "select id from contacts where email = $1", [email]);
  return String(row!.id);
}

beforeAll(async () => {
  db = await createDatabase();
}, 60_000);

async function saveTemplate(user: User, org: string, id: string | null = null): Promise<string> {
  const [row] = await as(user, "select save_template($1, $2, 'News', 'Hello', '', '[]'::jsonb) as id", [org, id]);
  return String(row!.id);
}

beforeEach(async () => {
  await db.exec("delete from auth.users; delete from public.organizations;");
  alice = await addUser(db);
  bob = await addUser(db);
  aliceOrg = await workspace(alice);
  bobOrg = await workspace(bob);
  await saveTemplate(alice, aliceOrg);
  await saveTemplate(bob, bobOrg);
});

describe("company separation", () => {
  const tables = ["organizations", "memberships", "lists", "contacts", "list_contacts", "suppressions", "templates"];

  test("every public table has Row Level Security, and the tests below cover all of them", async () => {
    const { rows } = await db.query<{ relname: string; relrowsecurity: boolean }>(
      "select relname, relrowsecurity from pg_class where relnamespace = 'public'::regnamespace and relkind in ('r', 'p')",
    );
    expect(rows.filter((r) => !r.relrowsecurity)).toEqual([]);
    // Campaign tables are covered in campaigns-database.test.ts, sign-up requests in signups-database.test.ts.
    const others = ["health", "campaigns", "campaign_recipients", "signup_requests"];
    expect(rows.map((r) => r.relname).sort()).toEqual([...tables, ...others].sort());
  });

  test.each(tables)("%s: people see only their own rows, visitors see nothing", async (table) => {
    const column = table === "organizations" ? "id" : "org_id";
    const rows = await as(alice, `select ${column} as org from ${table}`);
    expect(rows.length).toBeGreaterThan(0);
    expect(new Set(rows.map((r) => r.org))).toEqual(new Set([aliceOrg]));
    await expect(as(null, `select * from ${table}`)).rejects.toThrow(/permission denied/);
  });

  test.each(tables)("%s: nobody can insert or update directly", async (table) => {
    await expect(as(alice, `insert into ${table} default values`)).rejects.toThrow(/permission denied/);
    const column = table === "organizations" ? "name" : "org_id";
    await expect(as(alice, `update ${table} set ${column} = ${column}`)).rejects.toThrow(/permission denied/);
  });

  test("functions refuse another company's id", async () => {
    await expect(as(bob, importSql, [aliceOrg, "Mine now", people("x@example.com")])).rejects.toThrow(/cannot import/);
    expect(await as(bob, "select * from search_contacts($1, '', null, 50, 0)", [aliceOrg])).toEqual([]);
    expect(await as(bob, "select * from list_summaries($1)", [aliceOrg])).toEqual([]);
    expect(await as(bob, "select * from check_import($1, array['hana.sato@example.net'])", [aliceOrg])).toEqual([]);
  });

  test("another company's contact cannot be deleted or blocked by guessing its id", async () => {
    const id = await contactId(alice, "ben.hartley@example.com");
    expect(await as(bob, "select delete_contact($1) as ok", [id])).toEqual([{ ok: false }]);
    expect(await as(bob, "select block_contact($1) as ok", [id])).toEqual([{ ok: false }]);
    expect(await contactId(alice, "ben.hartley@example.com")).toBe(id);
  });

  test("a contact cannot be linked to another company's list, even by the database owner", async () => {
    const list = await db.query<{ id: string }>("select id from lists where org_id = $1", [bobOrg]);
    const id = await contactId(alice, "ben.hartley@example.com");
    await expect(
      db.query("insert into list_contacts values ($1, $2, $3)", [aliceOrg, list.rows[0]!.id, id]),
    ).rejects.toThrow(/foreign key/);
  });

  test("viewers can read but not change anything", async () => {
    await db.query("insert into memberships values ($1, $2, 'viewer')", [aliceOrg, bob.sub]);
    const [contact] = await as(bob, "select id from contacts where org_id = $1 limit 1", [aliceOrg]);
    expect(contact).toBeDefined();
    expect(await as(bob, "select delete_contact($1) as ok", [contact!.id])).toEqual([{ ok: false }]);
    expect(await as(bob, "select block_contact($1) as ok", [contact!.id])).toEqual([{ ok: false }]);
    await expect(as(bob, importSql, [aliceOrg, "List", people("x@example.com")])).rejects.toThrow(/cannot import/);
  });

  test("visitors who are not signed in can only unsubscribe or ask to join a list", async () => {
    const { rows } = await db.query(
      `select p.proname from pg_proc p where p.pronamespace = 'public'::regnamespace
       and has_function_privilege('anon', p.oid, 'execute') order by 1`,
    );
    expect(rows).toEqual([
      { proname: "request_signup" },
      { proname: "signup_page_details" },
      { proname: "unsubscribe" },
      { proname: "unsubscribe_details" },
    ]);
  });
});

describe("templates", () => {
  test("another company's template cannot be changed, moved or deleted", async () => {
    const id = await saveTemplate(alice, aliceOrg);
    await expect(saveTemplate(bob, aliceOrg)).rejects.toThrow(/cannot change/);
    await expect(saveTemplate(bob, aliceOrg, id)).rejects.toThrow(/cannot change/);
    await expect(saveTemplate(bob, bobOrg, id)).rejects.toThrow(/no longer exists/);
    expect(await as(bob, "select delete_template($1) as ok", [id])).toEqual([{ ok: false }]);
    expect(await as(alice, "select org_id from templates where id = $1", [id])).toEqual([{ org_id: aliceOrg }]);
  });

  test("saving again updates the same template, and oversized ones are refused", async () => {
    const id = await saveTemplate(alice, aliceOrg);
    expect(await saveTemplate(alice, aliceOrg, id)).toBe(id);
    const huge = JSON.stringify([{ type: "text", text: "x".repeat(100_001) }]);
    await expect(
      as(alice, "select save_template($1, null, 'Big', 'Hi', '', $2::jsonb)", [aliceOrg, huge]),
    ).rejects.toThrow(/check constraint/);
  });
});

describe("guest workspaces", () => {
  test("asking twice returns the same workspace", async () => {
    expect(await workspace(alice)).toBe(aliceOrg);
  });

  test("an expired workspace is unreadable at once, then deleted along with its guest", async () => {
    await db.query("update organizations set expires_at = now() - interval '1 minute' where id = $1", [aliceOrg]);
    expect(await as(alice, "select * from contacts")).toEqual([]);
    expect(await as(alice, "select * from my_workspace()")).toEqual([]);

    await db.query("update auth.users set created_at = now() - interval '25 hours' where id = $1", [alice.sub]);
    await db.exec("select private.delete_expired_demos()");
    expect((await db.query("select 1 from contacts where org_id = $1", [aliceOrg])).rows).toEqual([]);
    expect((await db.query("select 1 from auth.users where id = $1", [alice.sub])).rows).toEqual([]);
    expect(await as(bob, "select * from contacts")).not.toEqual([]);
  });

  test("presenter accounts do not expire", async () => {
    const presenter = await addUser(db, { guest: false });
    await workspace(presenter);
    expect(await as(presenter, "select expires_at from my_workspace()")).toEqual([{ expires_at: null }]);
  });

  test("guests cannot run the cleanup", async () => {
    await expect(as(alice, "select private.delete_expired_demos()")).rejects.toThrow(/permission denied/);
  });
});

describe("importing contacts", () => {
  test("counts new, saved, repeated and blocked people", async () => {
    const rows = people("new@example.com", "NEW@example.com ", "ben.hartley@example.com", "ivan.petrov@example.com");
    expect(await as(alice, importSql, [aliceOrg, "Autumn", rows])).toMatchObject([
      { added: 1, already_saved: 1, blocked: 1 },
    ]);
    expect(await as(alice, "select name, contacts::int from list_summaries($1)", [aliceOrg])).toEqual([
      { name: "Autumn", contacts: 2 },
      { name: "Garden members", contacts: 8 },
    ]);
  });

  test("a blocked person stays blocked after being deleted and imported again", async () => {
    const id = await contactId(alice, "ben.hartley@example.com");
    expect(await as(alice, "select block_contact($1) as ok", [id])).toEqual([{ ok: true }]);
    expect(await as(alice, "select delete_contact($1) as ok", [id])).toEqual([{ ok: true }]);
    expect(await as(alice, importSql, [aliceOrg, "Again", people("ben.hartley@example.com")])).toMatchObject([
      { added: 0, blocked: 1 },
    ]);
    expect(await as(alice, "select 1 from contacts where email = 'ben.hartley@example.com'")).toEqual([]);
  });

  test("real addresses are refused in a demo, and nothing from that import is saved", async () => {
    for (const bad of ["someone@gmail.com", "a@example.com.evil.com", "a@notexample.com", "a@example.con"]) {
      const rows = people("fine@example.com", bad);
      await expect(as(alice, importSql, [aliceOrg, "Real", rows]), bad).rejects.toThrow(/only accept/);
    }
    expect(await as(alice, "select 1 from contacts where email = 'fine@example.com'")).toEqual([]);
    expect(await as(alice, "select 1 from lists where name = 'Real'")).toEqual([]);
  });

  test("the first consent record is kept", async () => {
    await as(alice, "select import_contacts($1, 'X', 'other', 'changed', $2::jsonb)", [
      aliceOrg,
      people("ben.hartley@example.com"),
    ]);
    expect(
      await as(alice, "select consent_source from contacts where email = 'ben.hartley@example.com'"),
    ).toEqual([{ consent_source: "member" }]);
  });

  test("limits: 2,000 per import and 5,000 per workspace", async () => {
    const many = (n: number, tag: string) => people(...Array.from({ length: n }, (_, i) => `${tag}${i}@example.com`));
    await expect(as(alice, importSql, [aliceOrg, "Big", many(2001, "a")])).rejects.toThrow(/2,000/);
    await expect(as(alice, importSql, [aliceOrg, "Empty", "[]"])).rejects.toThrow(/2,000/);
    await as(alice, importSql, [aliceOrg, "Big", many(2000, "a")]);
    await as(alice, importSql, [aliceOrg, "Big", many(2000, "b")]);
    await expect(as(alice, importSql, [aliceOrg, "Big", many(2000, "c")])).rejects.toThrow(/5,000/);
  });

  test("searching treats % and _ as ordinary characters", async () => {
    expect(await as(alice, "select * from search_contacts($1, '%', null, 50, 0)", [aliceOrg])).toEqual([]);
    expect(await as(alice, "select email, total::int from search_contacts($1, 'BEN', null, 50, 0)", [aliceOrg])).toEqual(
      [{ email: "ben.hartley@example.com", total: 1 }],
    );
  });
});
