// Runs the real migrations on PGlite (Postgres in WASM) with a stub of Supabase's auth schema, then loads the Hot Lists
// catalogue from supabase/catalog/*.json, the same order production uses (npm run catalog:apply after db push).
// Each test file calls makeDb() for its own isolated database.
import { readdirSync, readFileSync } from 'node:fs'
import { PGlite } from '@electric-sql/pglite'
import { buildCatalogSyncSql, loadCatalog } from '../../scripts/sync-catalog.mjs'

export const A = '00000000-0000-0000-0000-00000000000a'
export const B = '00000000-0000-0000-0000-00000000000b'

// Minimal stand-in for what Supabase provides: roles, auth.users, auth.uid() from the JWT claims.
const SUPABASE_STUB = `
  create role anon nologin; create role authenticated nologin; create role service_role nologin;
  create schema auth;
  create table auth.users (id uuid primary key);
  create function auth.uid() returns uuid language sql stable as
    $$ select nullif(current_setting('request.jwt.claims', true)::json->>'sub', '')::uuid $$;
  grant usage on schema auth, public to anon, authenticated;
  grant execute on function auth.uid() to anon, authenticated;
  insert into auth.users values ('${A}'), ('${B}');
`

/**
 * Drops what only a real Supabase project has and our schema never uses: its managed extensions (pg_stat_statements,
 * supabase_vault, ...) and the realtime publication. Everything else in a migration runs unchanged.
 */
export const forPglite = (sql: string) =>
  sql.replace(/^CREATE EXTENSION IF NOT EXISTS [^;]+;$/gm, '').replace(/^ALTER PUBLICATION [^;]+;$/gm, '')

/** catalog: false gives the database as the migrations alone leave it (for checking the catalogue against them). */
export async function makeDb({ catalog = true }: { catalog?: boolean } = {}) {
  const db = new PGlite()
  await db.exec(SUPABASE_STUB)
  for (const f of readdirSync('supabase/migrations').sort()) await db.exec(forPglite(readFileSync(`supabase/migrations/${f}`, 'utf8')))
  await db.exec('reset all') // pg_dump output sets session options (empty search_path, row_security off) that must not leak into tests
  if (catalog) await db.exec(buildCatalogSyncSql(loadCatalog()))

  /** Runs sql as a signed-in user (or anon), the way PostgREST does: role + JWT claims, in a transaction. */
  const as = <T = Record<string, unknown>>(user: string | null, sql: string, params: unknown[] = []) =>
    db.transaction(async (tx) => {
      await tx.query(`select set_config('role', $1, true), set_config('request.jwt.claims', $2, true)`, [
        user ? 'authenticated' : 'anon',
        JSON.stringify(user ? { sub: user } : {}),
      ])
      return (await tx.query<T>(sql, params)).rows
    })
  return { db, as }
}
