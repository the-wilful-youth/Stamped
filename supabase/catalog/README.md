# Hot Lists catalogue

The curated Hot Lists live here, one file per list (`<slug>.json`). **These files are the source of truth**: edit them
in place. Catalogue changes never need a migration.

## Editing

- **Fix a site** (coordinates, name, town, source, notes): edit it in the file where it's defined.
- **Shared sites** (in several lists) are defined once, in the list with the lowest `sort`, and referenced by their
  `"slug"` string elsewhere.
- **Contested alternatives** sit under their main site in `"alternatives": [...]`.
- **Add a list**: create `<new-slug>.json` with a unique `slug` and `sort`. `kind` is `sacred` or `other`.

## Commands

```bash
npm run catalog:check            # validate every file: schema, unique slugs, references (no database)
npm test                         # test databases load the catalogue from these files, so this covers it too
npm run catalog:apply            # production dry run: reports exactly what would change, saves nothing
npm run catalog:apply -- --yes   # apply it
npm run catalog:sql > out.sql    # the SQL itself, to read or paste into the Supabase SQL editor
```

`catalog:apply` needs `DATABASE_URL` in `.env.local` (never `VITE_`-prefixed): Supabase dashboard → **Connect** →
**Session pooler** connection string, with your database password filled in. Run it after `npx supabase db push`, so
the tables exist first.

The app reads lists through `/api/catalog`, which Vercel caches for up to a day. Redeploy to show a change straight away.

## What a sync does, and doesn't

- Sites and lists are matched by `slug`, so their ids never change and users' visits stay linked.
- **Sites are never deleted.** Removing a site from a list deletes only that membership, so users' progress on that list
  can drop.
- **Lists are never deleted.** Removing a list's file leaves the list in the database.
- Removing an alternative doesn't clear its `alternative_of` link.
- A field missing from a site's JSON is written as empty (`null`) in the database: the file is the whole truth.
- Changing a `slug` creates a new site rather than renaming the old one. Don't rename slugs.
