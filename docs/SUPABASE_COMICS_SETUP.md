# MARVELVERSE Comics — Supabase setup and validation

This runbook is for a dedicated development/staging Supabase project only. Do not apply these migrations to a production database until the full authorization test matrix passes and a backup/rollback plan is approved.

## Before running migrations

1. Confirm the Supabase project is dedicated to MARVELVERSE Comics development or is an isolated Supabase database branch.
2. Confirm it contains no application tables that conflict with the Comics schema.
3. Take a database backup/snapshot if the project contains any data.
4. Keep the Supabase service-role key and database password out of chat, Git, browser code, and all `VITE_*` variables.
5. Open the project's SQL Editor while signed in as a project administrator.

## Apply in this exact order

Run one migration at a time and confirm it completes before moving to the next:

1. `supabase/migrations/0001_comics_core.sql` — core tables and constraints.
2. `supabase/migrations/0002_supabase_auth_rls.sql` — Auth foreign keys, owner bootstrap, RLS and grants.
3. `supabase/migrations/0003_comics_privilege_guards.sql` — owner, publication and asset lifecycle guardrails.
4. `supabase/migrations/0004_comics_storage_policies.sql` — private `comics-artwork` bucket and Storage policies.
5. `supabase/migrations/0005_creator_profile_bootstrap.sql` — creator profile creation on Auth signup.

Do not skip a failed migration or continue with later migrations after an error. Capture the exact error message and stop for review.

## Smoke checks

After all five migrations complete, run:

`supabase/tests/comics_foundation_smoke.sql`

Expected final notice:

`MARVELVERSE Comics schema, RLS, and Storage smoke checks passed.`

This checks that the required tables have RLS enabled, the Storage bucket and policies exist, audit events have no direct client-write policy, asset updates are revoked from authenticated clients, and required database triggers exist. It does not prove cross-user authorization behavior.

## Required two-account authorization test

Use two separate test users, Creator A and Creator B. Do not use a real personal account for negative permission tests.

- Sign up both users through Supabase Auth with a display name and handle in user metadata.
- Confirm each account receives exactly one `creator_profiles` row.
- As Creator A, create a draft series and confirm an owner membership is bootstrapped.
- As Creator B, verify the draft series, its issues, pages, and private assets are not readable.
- As Creator A, add Creator B as an editor; verify Creator B can read/edit allowed draft metadata.
- Verify Creator B cannot change owner membership, series ownership, rights category, monetization, series publication status, or issue publication status.
- Verify an authenticated browser cannot update asset metadata or set asset visibility to published.
- Verify Creator A can upload only to an object key prefixed with Creator A's Auth user UUID and only when a matching pending private asset row exists.
- Verify Creator B cannot read or delete Creator A's private artwork.
- Verify published assets can be read through Storage while draft assets remain inaccessible to anonymous users.
- Verify reading progress and bookmarks are isolated to the authenticated user.
- Verify clients cannot insert, update, or delete audit events.

## Current limitations

- The SQL migrations and smoke test are committed but have not been executed against the Supabase project.
- Auth UI/session integration, signed upload orchestration, server-side image validation/processing, creator studio, and publishing API are not implemented yet.
- Publishing and asset lifecycle changes are deliberately reserved for a trusted server-side workflow. The service-role credential must be stored only in a server-side Vercel environment variable and must never be exposed to the browser.
