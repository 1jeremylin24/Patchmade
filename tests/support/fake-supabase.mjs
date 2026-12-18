// A small stand-in for Supabase, so browser tests need no account, keys or internet.
// The database is real Postgres with our real migrations; only logins and the web layer are imitated.
// It can't prove that Supabase's own settings are right. Check those on the real project.
import { createHmac, randomUUID } from "node:crypto";
import http from "node:http";
import { addUser, createDatabase, queryAs } from "./database.mjs";

const PORT = 54321;
const MAX_ROWS = 1000; // Supabase's default "Max rows" setting
const PRESENTER = { email: "presenter@example.com", password: "correct-horse" };
const SECRET = "for-tests-only";

const db = await createDatabase();
const users = new Map(); // refresh token -> user
const presenter = await addUser(db, { guest: false });

const brokenPreviews = new Set(); // campaign ids whose email should fail to load

const encode = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");
const sign = (text) => createHmac("sha256", SECRET).update(text).digest("base64url");

function session(user) {
  const refresh_token = randomUUID();
  users.set(refresh_token, user);
  const expires_at = Math.floor(Date.now() / 1000) + 3600;
  const body = `${encode({ alg: "HS256", typ: "JWT" })}.${encode({ ...user, role: "authenticated", exp: expires_at })}`;
  return {
    access_token: `${body}.${sign(body)}`,
    refresh_token,
    expires_at,
    expires_in: 3600,
    token_type: "bearer",
    user: { id: user.sub, aud: "authenticated", is_anonymous: user.is_anonymous },
  };
}

function readUser(request) {
  const [head, payload, signature] = (request.headers.authorization ?? "").replace("Bearer ", "").split(".");
  if (!payload || sign(`${head}.${payload}`) !== signature) return null;
  const { sub, is_anonymous } = JSON.parse(Buffer.from(payload, "base64url").toString());
  return { sub, is_anonymous };
}

async function callFunction(user, name, args) {
  const { rows } = await db.query(
    "select proretset from pg_proc where proname = $1 and pronamespace = 'public'::regnamespace",
    [name],
  );
  if (!rows[0]) return [404, { code: "PGRST202", message: `No function ${name}` }];
  const keys = Object.keys(args);
  const call = `public.${name}(${keys.map((key, i) => `${key} => $${i + 1}`).join(", ")})`;
  const sql = rows[0].proretset
    ? `select coalesce(json_agg(t), '[]') as result from (select * from ${call} limit ${MAX_ROWS}) t`
    : `select to_json(${call}) as result`;
  const [row] = await queryAs(db, user, sql, Object.values(args));
  return [200, row.result];
}

async function handle(request, body) {
  const url = new URL(request.url, "http://localhost");
  const user = readUser(request);
  switch (url.pathname) {
    case "/ready":
      return [200, {}];
    case "/auth/v1/signup":
      return [200, session(await addUser(db))];
    case "/auth/v1/token": {
      if (url.searchParams.get("grant_type") === "refresh_token") {
        const known = users.get(body.refresh_token);
        return known ? [200, session(known)] : [400, { code: "refresh_token_not_found", msg: "Invalid Refresh Token" }];
      }
      return body.email === PRESENTER.email && body.password === PRESENTER.password
        ? [200, session(presenter)]
        : [400, { code: "invalid_credentials", msg: "Invalid login credentials" }];
    }
    case "/auth/v1/user":
      return user ? [200, { id: user.sub, aud: "authenticated" }] : [401, { code: "bad_jwt", msg: "invalid JWT" }];
    case "/auth/v1/logout":
      return [204, null];
    case "/rest/v1/health":
      return [200, await queryAs(db, user, "select message from health limit 1")];
    // The one table the app reads directly. Row Level Security decides what this person can see.
    case "/rest/v1/campaigns":
      if (brokenPreviews.has(url.searchParams.get("id").replace("eq.", ""))) return [500, { code: "XX000", message: "Failing on purpose" }];
      return [
        200,
        await queryAs(
          db,
          user,
          "select subject, preheader, blocks, sender_name, postal_address from campaigns where org_id = $1 and id = $2",
          ["org_id", "id"].map((name) => url.searchParams.get(name).replace("eq.", "")),
        ),
      ];
    // The second table the app reads directly: the report download pages through it.
    case "/rest/v1/campaign_recipients": {
      const [org, campaign] = ["org_id", "campaign_id"].map((name) => url.searchParams.get(name).replace("eq.", ""));
      const limit = Number(url.searchParams.get("limit") ?? 1000);
      const offset = Number(url.searchParams.get("offset") ?? 0);
      return [
        200,
        await queryAs(
          db,
          user,
          `select email, first_name, last_name, status, processed_at, unsubscribed_at from campaign_recipients
           where org_id = $1 and campaign_id = $2 order by email limit $3 offset $4`,
          [org, campaign, limit, offset],
        ),
      ];
    }
    case "/test/break-preview":
      brokenPreviews.add(body.id);
      return [200, {}];
    // Skips a campaign's waiting time, then runs the sender as the every-minute job would.
    case "/test/send-now":
      await db.query("update campaigns set send_at = now() where id = $1", [body.id]);
      await db.exec("select private.process_campaigns()");
      return [200, {}];
    // Lets a test expire the guest who owns this contact, then runs the hourly cleanup.
    case "/test/expire": {
      const mine = "select org_id from contacts where email = $1";
      await db.query(
        `update auth.users set created_at = now() - interval '2 days'
         where id in (select user_id from memberships where org_id in (${mine}))`,
        [body.email],
      );
      await db.query(`update organizations set expires_at = now() - interval '1 hour' where id in (${mine})`, [body.email]);
      await db.exec("select private.delete_expired_demos()");
      return [200, {}];
    }
  }
  const rpc = url.pathname.match(/^\/rest\/v1\/rpc\/(\w+)$/);
  return rpc ? callFunction(user, rpc[1], body) : [404, { message: "Not imitated" }];
}

http
  .createServer(async (request, response) => {
    let status, result;
    try {
      let text = "";
      for await (const chunk of request) text += chunk;
      [status, result] = await handle(request, text ? JSON.parse(text) : {});
    } catch (error) {
      // Postgres errors carry a code, and Supabase passes both on to the app.
      [status, result] = [400, { code: error.code ?? "XX000", message: error.message, details: null, hint: null }];
    }
    response.writeHead(status, { "Content-Type": "application/json" });
    response.end(result === null ? undefined : JSON.stringify(result));
  })
  .listen(PORT, () => console.log(`Stand-in Supabase on http://localhost:${PORT}`));
