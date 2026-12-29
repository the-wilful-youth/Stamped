# Security Policy

## Reporting a Vulnerability

If you find a security or privacy issue in Stamped (for example, a Row-Level Security bypass, exposed credential, CSP flaw, or data leak through shared links), please **do not** open a public GitHub issue.

Email **contact@thewilfulyouth.dev** with:
- A brief description of the issue and potential impact
- Steps to reproduce (or a proof of concept)
- Any affected route, RPC, or migration file

I will acknowledge reports within a few days and work on a fix before public disclosure.

## Scope

In scope:
- Authentication, session handling, and RLS policies in `supabase/migrations/`
- Shared link RPCs (`get_shared_trip`, `get_shared_atlas`, `get_public_atlas`)
- Vercel Edge Functions (`api/catalog.ts`, `api/geocode.ts`)
- Client-side XSS, CSP, or OAuth token handling

Out of scope:
- Third-party service availability (Supabase, OpenFreeMap, Photon, Esri, Ola Maps, LocationIQ)
- Missing rate limits on local development servers
