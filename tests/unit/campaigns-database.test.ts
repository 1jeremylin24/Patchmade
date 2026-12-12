import { randomUUID } from "node:crypto";
import { beforeAll, beforeEach, expect, test } from "vitest";
import { addUser, createDatabase, queryAs } from "../support/database.mjs";

type User = { sub: string; is_anonymous: boolean };
let db: Awaited<ReturnType<typeof createDatabase>>;
let alice: User, bob: User, org: string, bobOrg: string, list: string, template: string;

const as = (user: User, sql: string, params: unknown[] = []) => queryAs(db, user, sql, params);
const value = async (user: User, sql: string, params: unknown[] = []) => Object.values((await as(user, sql, params))[0]!)[0];
const create = (user = alice, key: string = randomUUID(), sendAt: string | null = null) =>
  value(user, "select create_campaign($1, $2, $3, $4, $5)", [org, key, template, list, sendAt]).then(String);
const stop = (user: User, id: string) => value(user, "select stop_campaign($1)", [id]);
const makeDue = (id: string) => db.query("update campaigns set send_at = now() - interval '1 second' where id = $1", [id]);
const run = (batch = 500) => db.query("select private.process_campaigns($1)", [batch]);
const report = async (id: string) => (await as(alice, "select * from list_campaigns($1)", [org])).find((c) => c.id === id)!;

beforeAll(async () => {
  db = await createDatabase();
}, 60_000);

beforeEach(async () => {
  await db.exec("delete from auth.users; delete from public.organizations;");
  [alice, bob] = [await addUser(db), await addUser(db)];
  org = String(await value(alice, "select create_demo_workspace()"));
  bobOrg = String(await value(bob, "select create_demo_workspace()"));
  list = String(await value(alice, "select id from lists limit 1"));
  template = String(await value(alice, "select save_template($1, null, 'T', 'Hello', '', '[]'::jsonb)", [org]));
});

test("the audience leaves out blocked people and counts people without a name", async () => {
  expect(await as(alice, "select * from preview_audience($1, $2)", [org, list])).toEqual([
    { recipients: 7, blocked: 1, emailed_recently: 0, nameless: 1 },
  ]);
});

test("every campaign waits five minutes, and nothing is sent before then", async () => {
  const id = await create();
  const past = await create(alice, randomUUID(), "2020-01-01T00:00:00Z");
  for (const campaign of [id, past]) {
    expect(await value(alice, "select send_at >= created_at + interval '5 minutes' from campaigns where id = $1", [campaign])).toBe(true);
  }
  await run();
  expect(await report(id)).toMatchObject({ status: "scheduled", recipients: 7, queued: 7 });
});

test("a double click creates one campaign", async () => {
  const key = randomUUID();
  const [first, second] = await Promise.all([create(alice, key), create(alice, key)]);
  expect(second).toBe(first);
  expect(await as(alice, "select id from campaigns")).toHaveLength(1);
});

test("running the sender again never handles anyone twice, and the numbers add up", async () => {
  const id = await create();
  await makeDue(id);
  await run();
  const times = await as(alice, "select email, processed_at from campaign_recipients order by email");
  await Promise.all([run(), run()]);
  expect(await as(alice, "select email, processed_at from campaign_recipients order by email")).toEqual(times);
  const r = await report(id);
  expect(r.status).toBe("sent");
  expect(Number(r.delivered) + Number(r.bounced) + Number(r.complained) + Number(r.skipped)).toBe(r.recipients);
});

test("undo works until sending starts, and then it is too late to undo", async () => {
  const id = await create();
  expect(await stop(alice, id)).toBe("cancelled");
  await makeDue(id);
  await run();
  expect(await report(id)).toMatchObject({ status: "cancelled", skipped: 7, delivered: 0 });
  expect(await stop(alice, id)).toBeNull();

  const sent = await create();
  await makeDue(sent);
  await run();
  expect(await stop(alice, sent)).toBeNull();
});

test("stopping halfway keeps the rest from going out", async () => {
  const id = await create();
  await makeDue(id);
  await run(3);
  expect(await report(id)).toMatchObject({ status: "sending", queued: 4 });
  expect(await stop(alice, id)).toBe("stopped");
  await run();
  expect(await report(id)).toMatchObject({ status: "stopped", queued: 0, skipped: 4 });
});

test("someone who unsubscribes after approval is skipped", async () => {
  const id = await create();
  await value(alice, "select block_contact(id) from contacts where email = 'ben.hartley@example.com'");
  await makeDue(id);
  await run();
  expect(await value(alice, "select status from campaign_recipients where campaign_id = $1 and email = 'ben.hartley@example.com'", [id])).toBe("skipped");
});

test("later edits do not change an approved campaign", async () => {
  const id = await create();
  await value(alice, "select save_template($1, $2, 'T', 'Changed', '', '[]'::jsonb)", [org, template]);
  await value(alice, "select delete_contact(id) from contacts where email = 'ben.hartley@example.com'");
  expect(await report(id)).toMatchObject({ subject: "Hello", recipients: 7 });
});

test("bounces and complaints go on the do-not-email list", async () => {
  const rows = JSON.stringify(Array.from({ length: 1000 }, (_, i) => ({ email: `p${i}@example.com` })));
  await as(alice, "select * from import_contacts($1, 'Garden members', 'member', '', $2::jsonb)", [org, rows]);
  const id = await create();
  await makeDue(id);
  await run(2000);
  const r = await report(id);
  expect(Number(r.bounced)).toBeGreaterThan(5);
  expect(Number(r.bounced)).toBeLessThan(80);
  const blocked = await as(alice, "select 1 from suppressions where reason in ('bounced', 'complained')");
  expect(blocked).toHaveLength(Number(r.bounced) + Number(r.complained));
});

test("people emailed or queued in the last day are counted, cancelled campaigns are not", async () => {
  const recent = () => value(alice, "select emailed_recently from preview_audience($1, $2)", [org, list]);
  const id = await create();
  expect(await recent()).toBe(7);
  await stop(alice, id);
  expect(await recent()).toBe(0);
});

test("a list with nobody to email is refused and leaves nothing behind", async () => {
  await as(alice, "select block_contact(id) from contacts");
  await expect(create()).rejects.toThrow(/nobody/);
  expect(await as(alice, "select id from campaigns")).toEqual([]);
});

test("another company cannot see, create, stop or run campaigns", async () => {
  const id = await create();
  expect(await as(bob, "select * from campaigns")).toEqual([]);
  expect(await as(bob, "select * from campaign_recipients")).toEqual([]);
  expect(await as(bob, "select * from list_campaigns($1)", [org])).toEqual([]);
  expect(await as(bob, "select * from preview_audience($1, $2)", [org, list])).toMatchObject([{ recipients: 0 }]);
  expect(await stop(bob, id)).toBeNull();
  await expect(create(bob)).rejects.toThrow(/cannot send/);
  // Bob's own workspace, but Alice's template and list.
  await expect(as(bob, "select create_campaign($1, $2, $3, $4, null)", [bobOrg, randomUUID(), template, list])).rejects.toThrow(/no longer exists/);
  await expect(as(alice, "select private.process_campaigns()")).rejects.toThrow(/permission denied/);
  await expect(as(alice, "update campaigns set status = 'sent'")).rejects.toThrow(/permission denied/);
  await expect(as(alice, "delete from campaign_recipients")).rejects.toThrow(/permission denied/);
});
