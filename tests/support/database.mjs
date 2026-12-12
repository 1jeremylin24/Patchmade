import { readFileSync, readdirSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";

const MIGRATIONS = new URL("../../supabase/migrations/", import.meta.url);

// The parts of Supabase our SQL relies on. Like Supabase's older default, it grants everything on new
// public tables and functions, so a migration that forgets to lock something down fails the tests.
const SUPABASE_STANDIN = `
  create role anon;
  create role authenticated;
  create schema auth;
  create table auth.users (
    id uuid primary key default gen_random_uuid(),
    is_anonymous boolean not null default false,
    created_at timestamptz not null default now()
  );
  create function auth.jwt() returns jsonb language sql stable as
    $$ select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb $$;
  create function auth.uid() returns uuid language sql stable as $$ select (auth.jwt() ->> 'sub')::uuid $$;
  grant usage on schema auth, public to anon, authenticated;
  alter default privileges in schema public grant all on tables to anon, authenticated;
  alter default privileges in schema public grant all on functions to anon, authenticated;
`;

/** A real Postgres running in memory, with every migration applied. */
export async function createDatabase() {
  const db = new PGlite();
  await db.exec(SUPABASE_STANDIN);
  const files = readdirSync(MIGRATIONS)
    .filter((file) => file.endsWith(".sql"))
    .sort();
  // Twice, because the migrations promise to be safe to re-run.
  for (const file of [...files, ...files]) {
    await db.exec(readFileSync(new URL(file, MIGRATIONS), "utf8"));
  }
  return db;
}

/**
 * @param {PGlite} db
 * @returns {Promise<{ sub: string, is_anonymous: boolean }>}
 */
export async function addUser(db, { guest = true } = {}) {
  const { rows } = await db.query("insert into auth.users (is_anonymous) values ($1) returning id", [guest]);
  return { sub: rows[0].id, is_anonymous: guest };
}

/**
 * Runs one query the way Supabase's API would for this person. Pass null for someone not signed in.
 * @param {PGlite} db
 * @param {{ sub: string, is_anonymous: boolean } | null} user
 * @param {string} sql
 * @param {unknown[]} params
 * @returns {Promise<Record<string, unknown>[]>}
 */
export async function queryAs(db, user, sql, params = []) {
  return db.transaction(async (tx) => {
    await tx.query("select set_config('request.jwt.claims', $1, true)", [user ? JSON.stringify(user) : ""]);
    await tx.exec(`set local role ${user ? "authenticated" : "anon"}`);
    return (await tx.query(sql, params)).rows;
  });
}
