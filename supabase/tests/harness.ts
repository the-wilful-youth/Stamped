// Runs the real migrations on PGlite (Postgres in WASM) with a stub of Supabase's auth schema.
// Each test file calls makeDb() for its own isolated database.
import { readdirSync, readFileSync } from 'node:fs'
import { PGlite } from '@electric-sql/pglite'

export const A = '00000000-0000-0000-0000-00000000000a'
export const B = '00000000-0000-0000-0000-00000000000b'

// Minimal stand-in for what Supabase provides: roles, auth.users, auth.uid() from the JWT claims.
const SUPABASE_STUB = `
  create role anon nologin; create role authenticated nologin;
  create schema auth;
  create table auth.users (id uuid primary key);
  create function auth.uid() returns uuid language sql stable as
    $$ select nullif(current_setting('request.jwt.claims', true)::json->>'sub', '')::uuid $$;
  grant usage on schema auth, public to anon, authenticated;
  grant execute on function auth.uid() to anon, authenticated;
  insert into auth.users values ('${A}'), ('${B}');
`

export async function makeDb() {
  const db = new PGlite()
  await db.exec(SUPABASE_STUB)
  for (const f of readdirSync('supabase/migrations').sort()) await db.exec(readFileSync(`supabase/migrations/${f}`, 'utf8'))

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
