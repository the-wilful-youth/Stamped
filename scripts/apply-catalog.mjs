#!/usr/bin/env node
// Applies supabase/catalog/*.json to a database (production after `supabase db push`).
//
//   npm run catalog:apply          # dry run: applies inside a transaction, reports what would change, rolls back
//   npm run catalog:apply -- --yes # same, then commits
//
// Needs DATABASE_URL (in .env.local, never VITE_-prefixed): Supabase dashboard → Connect → "Session pooler"
// connection string, with your database password filled in.

import { fileURLToPath } from 'node:url'
import { resolve } from 'node:path'
import { buildCatalogSyncSql, loadCatalog } from './sync-catalog.mjs'

// One row per catalogue entity, as text, so a change in any column shows up.
export const SNAPSHOT = {
  places: `select slug as key, row(name, alternate_names, city, region, country_code, lat, lon, elevation_m, verification_status,
                  source_reference, notes, (select a.slug from public.places a where a.id = p.alternative_of))::text as val
           from public.places p`,
  lists: `select slug as key, row(name, description, source_reference, kind, sort)::text as val from public.collections`,
  memberships: `select c.slug || '/' || p.slug as key, cp.position::text as val
                from public.collection_places cp join public.collections c on c.id = cp.collection_id join public.places p on p.id = cp.place_id`,
}

/** Compares two snapshots ({ key, val } rows per kind) into added / changed / removed keys. Pure, for testing. */
export function diffSnapshots(before, after) {
  const out = {}
  for (const kind of Object.keys(SNAPSHOT)) {
    const b = new Map(before[kind].map((r) => [r.key, r.val]))
    const a = new Map(after[kind].map((r) => [r.key, r.val]))
    out[kind] = {
      added: [...a.keys()].filter((k) => !b.has(k)).sort(),
      changed: [...a.keys()].filter((k) => b.has(k) && b.get(k) !== a.get(k)).sort(),
      removed: [...b.keys()].filter((k) => !a.has(k)).sort(),
    }
  }
  return out
}

/** Human summary of a diff, e.g. "places: 3 changed (kinnaur-kailash, …)". */
export function describeDiff(diff) {
  const lines = []
  for (const [kind, d] of Object.entries(diff)) {
    const parts = ['added', 'changed', 'removed'].filter((k) => d[k].length).map((k) => {
      const list = d[k].slice(0, 8).join(', ') + (d[k].length > 8 ? `, … ${d[k].length - 8} more` : '')
      return `${d[k].length} ${k} (${list})`
    })
    lines.push(`${kind}: ${parts.length ? parts.join('; ') : 'no change'}`)
  }
  return lines.join('\n')
}

const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)
if (isMain) {
  try {
    process.loadEnvFile('.env.local')
  } catch {
    // no .env.local: use the shell environment
  }
  const url = process.env.DATABASE_URL
  if (!url) {
    console.error('Set DATABASE_URL in .env.local: Supabase dashboard → Connect → "Session pooler" connection string, with your database password.')
    process.exit(1)
  }
  // Check the URL ourselves: the driver's own error echoes the whole string, password included.
  let parsed
  try {
    parsed = new URL(url)
  } catch {
    console.error('DATABASE_URL is not a valid URL (value not shown). Copy the Session pooler string from Supabase → Connect, with your password in place of [YOUR-PASSWORD].')
    process.exit(1)
  }
  if (!/^postgres(ql)?:$/.test(parsed.protocol) || !parsed.password || parsed.password.includes('<') || parsed.hostname.includes('<')) {
    console.error('DATABASE_URL looks incomplete (value not shown): it needs postgresql://, your real password and the pooler host, with no <placeholders>.')
    process.exit(1)
  }
  const commit = process.argv.includes('--yes')
  const { default: postgres } = await import('postgres')
  const local = /@(localhost|127\.0\.0\.1)[:/]/.test(url) // the local Supabase stack has no TLS
  const sql = postgres(url, { max: 1, ssl: local ? false : 'require', onnotice: () => {} })
  const body = buildCatalogSyncSql(loadCatalog()).replace(/^(begin|commit);$/gm, '') // runs inside our own transaction
  const ROLLBACK = Symbol('dry run')
  const snapshot = async (tx) => Object.fromEntries(await Promise.all(Object.entries(SNAPSHOT).map(async ([k, q]) => [k, await tx.unsafe(q)])))
  const redact = (e) => (e instanceof Error ? e.message : String(e)).replaceAll(url, '[DATABASE_URL]').replaceAll(parsed.password, '[password]')
  try {
    await sql.begin(async (tx) => {
      const before = await snapshot(tx)
      await tx.unsafe(body)
      console.log(describeDiff(diffSnapshots(before, await snapshot(tx))))
      if (!commit) throw ROLLBACK
    })
    console.log('\nApplied. The app reads lists through /api/catalog, which Vercel caches for up to a day; redeploy to show the change straight away.')
  } catch (e) {
    if (e === ROLLBACK) console.log('\nDry run: nothing was saved. Run `npm run catalog:apply -- --yes` to apply.')
    else {
      console.error('Catalogue sync failed, nothing was saved:', redact(e))
      process.exitCode = 1
    }
  } finally {
    await sql.end()
  }
}
