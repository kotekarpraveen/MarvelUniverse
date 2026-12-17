# MARVELVERSE Comics — Supabase setup and validation

This runbook covers the Comics schema rollout. The current target is the existing production Supabase project, so treat every migration as a production database change. Do not run the migration batch until the preflight, backup, and approval gates below are complete.

## Production rollout gates — mandatory

1. Confirm the Supabase project URL matches the intended MARVELVERSE production project.
2. Take and verify a recoverable database backup/snapshot. Confirm the restore procedure and recovery point before changing the database.
3. Inventory the existing `public` schema, `auth.users` triggers, Storage buckets, and Storage policies. Confirm there are no name collisions with the Comics tables, functions, triggers, or the `comics-artwork` bucket.
4. Specifically inspect whether a bucket named `comics-artwork` already exists. Migration 0004 uses `ON CONFLICT DO UPDATE` and will set that bucket to private with a 50 MiB limit and a fixed MIME allow-list. Do not run it if an existing bucket is used by another feature; revise the migration to use a new dedicated bucket ID first.
5. Confirm migration 0005 removes the earlier draft's project-wide Auth trigger. Creator profiles are created only during authenticated Comics creator onboarding; ordinary application signups must not create Comics profiles.
6. Confirm the existing app's Auth signup flow and profile tables do not conflict with the new trigger or the new `creator_profiles` table.
7. Apply one migration at a time during a low-traffic window. Stop immediately on any error; do not continue to later migrations.
8. Run the SQL smoke test and the two-account authorization tests below. Do not announce the backend as production-ready until these tests pass.
9. Keep the existing production website under observation after the rollout. Have a tested rollback/restore plan; do not assume dropping the new tables is a safe rollback after data has been created.

The current tool session does not have a verified database connection, so it cannot inspect the live schema, take a backup, apply SQL, or run database tests. Those steps must be completed in the Supabase Dashboard by an authorized project administrator. Never paste a service-role key or database password into chat.

## Apply in this exact order

Run one migration at a time and confirm it completes before moving to the next:

1. `supabase/migrations/0001_comics_core.sql` — core tables and constraints.
2. `supabase/migrations/0002_supabase_auth_rls.sql` — Auth foreign keys, owner bootstrap, RLS and grants.
3. `supabase/migrations/0003_comics_privilege_guards.sql` — owner, publication and asset lifecycle guardrails.
4. `supabase/migrations/0004_comics_storage_policies.sql` — private `comics-artwork` bucket and Storage policies.
5. `supabase/migrations/0005_creator_profile_bootstrap.sql` — remove the draft global Auth trigger; profile creation is deferred to authenticated creator onboarding.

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
