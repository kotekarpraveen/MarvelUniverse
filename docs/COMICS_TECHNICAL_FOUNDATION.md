# MARVELVERSE Comics — Technical Foundation

**Status:** Phase 1 foundation in review; Supabase project provisioned  
**Target repository:** `kotekarpraveen/MarvelUniverse`  
**Integration:** Existing React + TypeScript + Vite application

## Goals

1. Add Comics as a first-class area inside the existing MARVELVERSE application.
2. Keep current movie, series, character, universe, and timeline experiences intact.
3. Support original creator-owned stories separately from non-commercial fan-fiction.
4. Model series, arcs, issues, pages, panels, creator permissions, reading progress, and bookmarks.
5. Keep artwork binary data in object storage; keep metadata and object keys in PostgreSQL.
6. Make publishing auditable and permission-checked on the server.

## Proposed stack

- **Frontend:** Existing React 19, TypeScript, Vite, Tailwind CSS.
- **Database:** PostgreSQL.
- **Authentication:** Supabase Auth (selected).
- **Artwork:** Supabase Storage (selected); private buckets, signed upload/download URLs, and CDN delivery.
- **API:** Versioned server-side Comics API. The existing Vercel deployment currently has Vercel serverless API handlers; use that deployment model for the first API slice unless local runtime constraints require a separate service.
- **Validation:** Zod at API boundaries (dependency to be added only when implementation begins).
- **Testing:** Unit tests for domain rules, API integration tests, permission tests, and existing project build/regression checks.

The Supabase project has been provisioned and its URL plus publishable key are configured as encrypted Vercel Preview environment variables for `feat/comics-discovery-reader-ui`. The publishable key is intended for browser use; service-role keys and database passwords must remain server-only and must never use a `VITE_` prefix. The SQL migrations are committed but have not been applied to the live database.

## Domain boundaries

- `original`: independently created MARVELVERSE-owned/creator-owned content. Ownership and licence terms must be recorded before publication.
- `fan_fiction`: Marvel-related fan-created content. Keep clearly labelled and non-commercial unless documented authorization permits otherwise.
- The database records the declared content category and rights metadata; it does not itself establish legal ownership or grant a licence.
- Do not use Marvel trademarks, characters, logos, or copyrighted artwork in original content unless the relevant rights are documented.

## Core entities

- `creator_profiles`: creator identity and public profile.
- `creator_memberships`: owner/editor/contributor permissions scoped to a series.
- `comic_series`: title, synopsis, creator, category, rights statement, status, cover asset.
- `comic_arcs`: optional story arcs within a series.
- `comic_issues`: numbered issues, publication status and release metadata.
- `comic_assets`: storage metadata; never store image binaries in database rows.
- `comic_pages`: ordered page records referencing assets.
- `comic_panels`: optional panel metadata for guided/panel reading.
- `comic_reading_progress`: per-user resume location, synchronized across devices.
- `comic_bookmarks`: per-user saved issue/page locations.
- `comic_audit_events`: immutable event trail for important creator/publishing actions.

The schema is defined in `supabase/migrations/0001_comics_core.sql`. Supabase Auth foreign keys and initial RLS policies are in `0002_supabase_auth_rls.sql`; additional triggers in `0003_comics_privilege_guards.sql` prevent client-side owner-role tampering, direct series/issue publishing, and asset lifecycle/metadata changes. Authenticated clients can create only pending private asset records; the server-only service role validates and processes assets and performs publishing transitions. The private artwork bucket and ownership-scoped Storage policies are in `0004_comics_storage_policies.sql`. Creator profiles are created only when an authenticated user enters the creator-onboarding flow; there is no project-wide `auth.users` signup trigger. Apply migrations in numeric order only after completing the production preflight, verified backup, and approval gates in `docs/SUPABASE_COMICS_SETUP.md`.

## API contract outline

All write operations require authentication and server-side authorization.

| Method | Route | Purpose |
|---|---|---|
| GET | `/api/comics/series` | Public published-series catalogue |
| GET | `/api/comics/series/:slug` | Published series detail |
| GET | `/api/comics/issues/:id` | Published issue metadata and page manifest |
| PUT | `/api/comics/progress/:issueId` | Upsert authenticated user's reading progress |
| GET | `/api/comics/progress` | Current user's recent reading progress |
| POST | `/api/comics/bookmarks` | Create bookmark |
| DELETE | `/api/comics/bookmarks/:id` | Delete own bookmark |
| POST | `/api/creator/series` | Create a draft series |
| PATCH | `/api/creator/series/:id` | Edit a series with owner/editor permission |
| POST | `/api/creator/issues/:id/assets/upload-url` | Request a short-lived upload URL |
| POST | `/api/creator/issues/:id/publish` | Validate and publish an issue |

The API must never trust a client-supplied creator ID, role, publication status, storage key, or rights flag. Derive identity from the verified session, check membership on every write, validate upload ownership and content type, and enforce publication transitions server-side.

## Security requirements

- Verify session tokens server-side; never treat a decoded but unverified JWT as authentication.
- Deny by default. Enforce series-scoped permissions on every creator endpoint.
- Use short-lived signed upload URLs; private drafts must not be publicly addressable.
- Validate MIME type, file signature, dimensions, file size, and allowed image formats.
- Generate storage keys server-side; do not accept arbitrary paths from the browser.
- Rate-limit authentication, upload URL, progress, and publishing endpoints.
- Sanitize rich text and reject executable markup.
- Record publish/unpublish, rights changes, role changes, and asset replacement in the audit trail.
- Keep service-role keys and database credentials server-only.
- Add provider-specific row-level security before exposing direct database access to the browser.

## Reader performance requirements

- Store image dimensions and byte size in asset metadata.
- Generate reader-sized derivatives and thumbnails during upload.
- Lazy-load pages near the viewport; preload only the next page or small bounded window.
- Persist progress with debouncing and flush on page change/visibility change.
- Reader must gracefully handle offline/network interruptions without losing the last confirmed progress.
- Do not preload an entire long issue into memory.

## Delivery sequence

1. **Foundation (this branch):** architecture, schema, constraints, and domain boundaries.
2. **Backend slice:** database provider setup, migrations, authenticated API, creator membership checks.
3. **Asset pipeline:** private `comics-artwork` bucket, owner-scoped uploads, signed reads, image derivatives, CDN/publication rules.
4. **Discovery:** series and issue catalogue integrated into existing route/navigation architecture.
5. **Reader:** page and vertical-scroll modes, progress, bookmarks, resume.
6. **Creator Studio:** draft editing, preview, issue validation, publishing workflow.
7. **Intelligence:** character links, timelines, crossovers, and reading order.
8. **Hardening:** moderation, accessibility, security, performance, analytics, backup/restore.

## Current provisioning status

- Supabase project URL and publishable key are configured in Vercel Preview for the Comics UI feature branch only.
- No production environment variables have been changed.
- Migrations `0001` through `0005` are committed to the foundation branch; none has been applied to the live database.
- Migration `0004_comics_storage_policies.sql` defines the private `comics-artwork` bucket, MIME/size limits, owner-scoped uploads/deletes, and reads only for assets marked published.
- Migration `0005_creator_profile_bootstrap.sql` explicitly removes the earlier draft's global Auth trigger. Creator profiles are created on demand by the authenticated onboarding flow.
- The bucket and policies are committed but have not been created in the live Supabase project.
- Browser auth integration, creator account UI, on-demand profile creation, upload flow, and end-to-end database validation remain pending.
- The publishable key is safe to expose in a browser bundle by design. Never expose a Supabase `service_role` key or database password in client code, Vite variables, Git, or chat.

## Acceptance gates

- Existing production routes and catalogue data remain unchanged by the Comics feature.
- Existing build and integrity scripts pass.
- Migration applies cleanly to an empty PostgreSQL database and can be rolled back.
- Public APIs expose published content only.
- A creator cannot read or modify another creator's drafts without explicit membership.
- A reader cannot update another user's progress or bookmarks.
- A draft issue cannot be published without valid pages, rights metadata, and a valid cover/asset manifest.
- No live provider integration until credentials and deployment configuration are supplied securely.
