# AI Comic Studio — Supabase rollout notes

## What this migration adds
Apply `supabase/migrations/0006_comic_studio_projects.sql` only after the Comics foundation migrations 0001–0005 have been reviewed and approved for the target Supabase project.

It creates `public.comic_studio_projects`, a private workspace table containing:
- Series title and content category (original or fan-fiction).
- Reading format, genre, story premise, lead character and planned issue count.
- Draft lifecycle status and timestamps.

## Authorization
- Creator accounts can insert projects only with their own Auth user ID.
- Creators can select, update and delete only their own project rows.
- Administrators can read/update/delete all project rows only when the signed JWT contains the trusted `app_metadata.role=admin` claim.
- Never use `user_metadata` for authorization; users can edit their own user metadata.
- Ownership transfer and publishing status transitions are blocked for browser clients. Those operations require a trusted server-side workflow.
- Anonymous users have no table privileges.

Provision an administrator claim only through a trusted Supabase administrative workflow. Do not expose the service-role key to the browser or paste it into chat.

## Preview environment isolation

The existing Comics integration documented in PR #35 targets the existing production Supabase project, even though its Vercel variables are scoped to a Preview branch. Preview-only Vercel scope does not make the Supabase database itself a staging database.

Before exercising creator sign-up, profile onboarding, or project writes, provision a separate Supabase staging project and configure this branch's Preview variables with that staging project's URL and publishable key. Do not reuse production Supabase credentials for write-enabled acceptance tests. Never put a service-role key in a `VITE_` variable or browser bundle.

The Vercel integration exposes existing encrypted variable values only as encrypted payloads in this workflow; they cannot be safely copied into a second branch configuration. Set the staging URL and publishable key directly in Vercel Preview settings (branch: `feat/ai-comic-studio`) or provide the public URL and publishable key for configuration. Keep production environment variables untouched.

## Application configuration
The Studio frontend uses:
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY`

Configure these in Vercel Preview environment settings for the feature branch before testing Auth. The publishable key is intended for browser use; RLS remains mandatory. Never configure a service-role key with a `VITE_` prefix.

The current client keeps the short-lived Auth session in tab-scoped `sessionStorage`, refreshes it when needed and never stores the user's password. This is not a substitute for a broader XSS review or a future server-managed session design.

## Validation gates
1. Confirm the Supabase project identity and take a verified backup before any schema change.
2. Apply migrations 0001–0005 in order, if not already applied and validated.
3. Apply 0006 separately; stop on any SQL error.
4. Run `supabase/tests/comic_studio_projects_smoke.sql`.
5. Test two separate creator accounts: A must not read/update/delete B's project; B must not read/update/delete A's project.
6. Verify anonymous requests cannot read the project table.
7. Verify an account with a trusted admin app_metadata claim can view projects across creators, and a normal user cannot self-assign admin through user_metadata.
8. Verify browser clients cannot transfer project ownership or set a project to published.
9. Test sign-up with email confirmation enabled and disabled, sign-in, refresh after token expiry and sign-out.

## Current status
Migration 0006 and the frontend integration are committed to the feature branch only. The live Supabase database has not been inspected or changed, and the new migration and smoke test have not been executed. This branch has no usable Supabase Preview credentials; blank branch-scoped placeholders are fail-closed. Use a separate staging Supabase project before auth or persistence testing.
