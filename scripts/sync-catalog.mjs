#!/usr/bin/env node
// Validates supabase/catalog/*.json and generates an idempotent SQL sync transaction.
//
// Usage:
//   node scripts/sync-catalog.mjs --check          # validate all JSON files (fast, no DB)
//   node scripts/sync-catalog.mjs --sql            # print idempotent SQL to stdout
//   node scripts/sync-catalog.mjs --write <file>   # write idempotent SQL to <file>
//
// Safety guarantees:
//   - Upserts places and collections by slug, so existing UUIDs never change.
//   - Never deletes rows from public.places or public.collections, so visits stay linked.
//   - Updates public.collection_places memberships only for collections defined on disk.

import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { z } from 'zod'

const DEFAULT_CATALOG_DIR = resolve(fileURLToPath(new URL('../supabase/catalog', import.meta.url)))

const Slug = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'slug must be lowercase kebab-case')

const BasePlaceSchema = z
  .object({
    slug: Slug,
    name: z.string().min(1),
    alternate_names: z.array(z.string().min(1)).optional(),
    city: z.string().min(1).max(120).optional(),
    region: z.string().min(1).optional(),
    country_code: z.string().length(2),
    lat: z.number().min(-90).max(90),
    lon: z.number().min(-180).max(180),
    elevation_m: z.number().int().min(-500).max(9000).optional(),
    verification_status: z.enum(['verified', 'unverified', 'contested']),
    source_reference: z.string().min(1),
    notes: z.string().min(1).optional(),
  })
  .strict()

const PlaceSchema = BasePlaceSchema.extend({
  alternatives: z.array(BasePlaceSchema).optional(),
}).strict()

const CollectionSchema = z
  .object({
    slug: Slug,
    name: z.string().min(1),
    description: z.string().min(1).optional(),
    source_reference: z.string().min(1),
    kind: z.enum(['sacred', 'other']), // the database's check constraint
    sort: z.number().int(),
    places: z.array(z.union([Slug, PlaceSchema])).min(1),
  })
  .strict()

/**
 * Loads, validates, and cross-checks all Hot List JSON files in catalogDir.
 * @param {string} [catalogDir]
 */
export function loadCatalog(catalogDir = DEFAULT_CATALOG_DIR) {
  const files = readdirSync(catalogDir)
    .filter((f) => f.endsWith('.json') && !f.startsWith('_'))
    .sort()

  const collections = []
  const placesBySlug = new Map()
  const alternativeParent = new Map()
  const collectionSlugs = new Set()

  for (const file of files) {
    const raw = JSON.parse(readFileSync(join(catalogDir, file), 'utf8'))
    const parsed = CollectionSchema.safeParse(raw)
    if (!parsed.success) {
      throw new Error(`Invalid catalog file ${file}: ${parsed.error.message}`)
    }
    const col = parsed.data
    if (`${col.slug}.json` !== file) {
      throw new Error(`File name mismatch: ${file} has slug "${col.slug}"`)
    }
    if (collectionSlugs.has(col.slug)) {
      throw new Error(`Duplicate collection slug "${col.slug}"`)
    }
    collectionSlugs.add(col.slug)

    const orderedSlugs = []
    const seenInCol = new Set()
    for (const entry of col.places) {
      if (typeof entry === 'string') {
        if (seenInCol.has(entry)) throw new Error(`Duplicate place "${entry}" in ${file}`)
        seenInCol.add(entry)
        orderedSlugs.push(entry)
        continue
      }
      if (placesBySlug.has(entry.slug)) {
        throw new Error(`Duplicate place definition "${entry.slug}" in ${file}`)
      }
      if (seenInCol.has(entry.slug)) {
        throw new Error(`Duplicate place "${entry.slug}" in ${file}`)
      }
      seenInCol.add(entry.slug)
      const { alternatives, ...primary } = entry
      placesBySlug.set(primary.slug, primary)
      orderedSlugs.push(primary.slug)

      if (alternatives) {
        for (const alt of alternatives) {
          if (placesBySlug.has(alt.slug)) {
            throw new Error(`Duplicate alternative place slug "${alt.slug}" in ${file}`)
          }
          placesBySlug.set(alt.slug, alt)
          alternativeParent.set(alt.slug, primary.slug)
        }
      }
    }

    collections.push({
      slug: col.slug,
      name: col.name,
      description: col.description ?? null,
      source_reference: col.source_reference,
      kind: col.kind,
      sort: col.sort,
      place_slugs: orderedSlugs,
    })
  }

  // Verify every string reference points to a defined primary place
  for (const col of collections) {
    for (const slug of col.place_slugs) {
      if (!placesBySlug.has(slug)) {
        throw new Error(`Collection "${col.slug}" references unknown place slug "${slug}"`)
      }
      if (alternativeParent.has(slug)) {
        throw new Error(`Collection "${col.slug}" directly lists alternative "${slug}"`)
      }
    }
  }

  collections.sort((a, b) => a.sort - b.sort || a.slug.localeCompare(b.slug))

  return {
    collections,
    places: [...placesBySlug.values()],
    alternatives: [...alternativeParent.entries()].map(([slug, parent_slug]) => ({ slug, parent_slug })),
  }
}

function sqlLit(val) {
  if (val == null) return 'null'
  if (typeof val === 'number') return String(val)
  return `'${String(val).replace(/'/g, "''")}'`
}

function sqlTextArray(arr) {
  if (!arr || arr.length === 0) return `'{}'::text[]`
  return `array[${arr.map(sqlLit).join(', ')}]::text[]`
}

/**
 * Generates an idempotent PostgreSQL transaction syncing the catalog JSON files.
 * @param {ReturnType<typeof loadCatalog>} catalog
 */
export function buildCatalogSyncSql(catalog) {
  const lines = [
    '-- Generated by scripts/sync-catalog.mjs from supabase/catalog/*.json',
    '-- Safe to re-run: upserts by slug, keeps all existing UUIDs, never deletes places.',
    'begin;',
    '',
  ]

  // 1. Upsert all places (primary + alternatives)
  if (catalog.places.length > 0) {
    lines.push('insert into public.places (')
    lines.push('  slug, name, alternate_names, city, region, country_code,')
    lines.push('  lat, lon, elevation_m, verification_status, source_reference, notes')
    lines.push(') values')
    const placeRows = catalog.places.map(
      (p) =>
        `  (${sqlLit(p.slug)}, ${sqlLit(p.name)}, ${sqlTextArray(p.alternate_names)}, ${sqlLit(p.city ?? null)}, ${sqlLit(p.region ?? null)}, ${sqlLit(p.country_code)}, ${sqlLit(p.lat)}, ${sqlLit(p.lon)}, ${sqlLit(p.elevation_m ?? null)}, ${sqlLit(p.verification_status)}, ${sqlLit(p.source_reference)}, ${sqlLit(p.notes ?? null)})`,
    )
    lines.push(placeRows.join(',\n'))
    lines.push('on conflict (slug) do update set')
    lines.push('  name = excluded.name,')
    lines.push('  alternate_names = excluded.alternate_names,')
    lines.push('  city = excluded.city,')
    lines.push('  region = excluded.region,')
    lines.push('  country_code = excluded.country_code,')
    lines.push('  lat = excluded.lat,')
    lines.push('  lon = excluded.lon,')
    lines.push('  elevation_m = excluded.elevation_m,')
    lines.push('  verification_status = excluded.verification_status,')
    lines.push('  source_reference = excluded.source_reference,')
    lines.push('  notes = excluded.notes;')
    lines.push('')
  }

  // 2. Link alternative_of relationships
  if (catalog.alternatives.length > 0) {
    lines.push('update public.places alt')
    lines.push('set alternative_of = primary_p.id')
    lines.push('from (values')
    lines.push(catalog.alternatives.map((a) => `  (${sqlLit(a.slug)}, ${sqlLit(a.parent_slug)})`).join(',\n'))
    lines.push(') as v(alt_slug, parent_slug)')
    lines.push('join public.places primary_p on primary_p.slug = v.parent_slug')
    lines.push('where alt.slug = v.alt_slug and alt.alternative_of is distinct from primary_p.id;')
    lines.push('')
  }

  // 3. Upsert collections
  if (catalog.collections.length > 0) {
    lines.push('insert into public.collections (slug, name, description, source_reference, kind, sort) values')
    lines.push(
      catalog.collections
        .map(
          (c) =>
            `  (${sqlLit(c.slug)}, ${sqlLit(c.name)}, ${sqlLit(c.description)}, ${sqlLit(c.source_reference)}, ${sqlLit(c.kind)}, ${sqlLit(c.sort)})`,
        )
        .join(',\n'),
    )
    lines.push('on conflict (slug) do update set')
    lines.push('  name = excluded.name,')
    lines.push('  description = excluded.description,')
    lines.push('  source_reference = excluded.source_reference,')
    lines.push('  kind = excluded.kind,')
    lines.push('  sort = excluded.sort;')
    lines.push('')
  }

  // 4. Sync collection_places ordering and memberships for listed collections
  for (const c of catalog.collections) {
    lines.push(`insert into public.collection_places (collection_id, place_id, position)`)
    lines.push(`select c.id, p.id, m.ord`)
    lines.push(`from unnest(${sqlTextArray(c.place_slugs)}) with ordinality m(slug, ord)`)
    lines.push(`join public.collections c on c.slug = ${sqlLit(c.slug)}`)
    lines.push(`join public.places p on p.slug = m.slug`)
    lines.push(`on conflict (collection_id, place_id) do update set position = excluded.position;`)
    lines.push(`delete from public.collection_places cp`)
    lines.push(`using public.collections c`)
    lines.push(`where cp.collection_id = c.id`)
    lines.push(`  and c.slug = ${sqlLit(c.slug)}`)
    lines.push(`  and not exists (`)
    lines.push(`    select 1 from public.places p`)
    lines.push(`    where p.id = cp.place_id and p.slug = any(${sqlTextArray(c.place_slugs)})`)
    lines.push(`  );`)
    lines.push('')
  }

  lines.push('commit;')
  lines.push('')
  return lines.join('\n')
}

// CLI entry point
const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)
if (isMain) {
  const args = process.argv.slice(2)
  const mode = args[0] ?? '--check'
  const catalog = loadCatalog()

  if (mode === '--check') {
    console.log(
      `Catalog OK: ${catalog.collections.length} collections, ${catalog.places.length} places (${catalog.alternatives.length} alternatives).`,
    )
  } else if (mode === '--sql') {
    process.stdout.write(buildCatalogSyncSql(catalog))
  } else if (mode === '--write') {
    const outFile = args[1]
    if (!outFile) {
      console.error('Usage: node scripts/sync-catalog.mjs --write <output.sql>')
      process.exit(1)
    }
    writeFileSync(outFile, buildCatalogSyncSql(catalog))
    console.log(`Wrote idempotent sync SQL to ${outFile}`)
  } else {
    console.error(`Unknown option: ${mode}`)
    console.error('Usage: node scripts/sync-catalog.mjs [--check | --sql | --write <file>]')
    process.exit(1)
  }
}
