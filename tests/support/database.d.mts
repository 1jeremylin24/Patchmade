import type { PGlite } from "@electric-sql/pglite";

export type TestUser = { sub: string; is_anonymous: boolean };
export function createDatabase(): Promise<PGlite>;
export function addUser(db: PGlite, options?: { guest?: boolean }): Promise<TestUser>;
export function queryAs(
  db: PGlite,
  user: TestUser | null,
  sql: string,
  params?: unknown[],
): Promise<Record<string, unknown>[]>;
