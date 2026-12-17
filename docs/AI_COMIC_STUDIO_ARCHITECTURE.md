# MARVELVERSE AI Comic Studio — Architecture

## Product decisions
- Access: administrators and registered creators.
- Workflow: AI-first, with creator review, editing and approval at each stage.
- Content: original MARVELVERSE stories and separately labelled Marvel fan-fiction.
- Reading outputs: page-by-page and vertical-scroll.
- Art direction: cinematic.
- The existing public Comics reader remains unchanged in this delivery slice.

## System context

```mermaid
flowchart TD
  U[Admin / Creator] --> UI[React Comic Studio]
  UI --> AUTH[Supabase Auth]
  UI --> API[Authenticated Studio API]
  API --> ORCH[AI Orchestrator]
  ORCH --> LLM[Story / Script Model Adapter]
  ORCH --> IMG[Image Generation Adapter]
  API --> DB[(Supabase Postgres)]
  ORCH --> JOBS[Generation Job Queue]
  JOBS --> WORKER[Background Worker]
  WORKER --> STORE[(Private Supabase Storage)]
  DB --> PUB[Validated Publishing Service]
  STORE --> PUB
  PUB --> READER[Existing MARVELVERSE Reader]
```

## Frontend modules
1. Studio dashboard and project list.
2. Series brief and rights classification.
3. Story bible and issue/script editor.
4. Character bible with stable character IDs and visual reference assets.
5. Scene planner and panel storyboard.
6. Artwork generation/revision workspace.
7. Comic assembly, lettering and page/vertical layout.
8. Review, continuity checks and publishing.

## Backend boundaries
- Browser uses only the Supabase publishable key and authenticated user session.
- All AI calls run server-side. Provider secrets never enter Vite client bundles.
- A provider adapter isolates model vendors and supports retries, timeouts, usage accounting and provider replacement.
- Generation requests create durable jobs; workers update status and write outputs to private Storage.
- Signed upload/download URLs are short-lived. Draft artwork remains private.
- Publishing is a separate validated server workflow; browser clients cannot set publication state directly.
- Authorization is enforced by PostgreSQL RLS and database triggers, not UI role checks alone.

## Core domain model
Existing foundation migrations define creator profiles/memberships, comic series/arcs/issues/assets/pages/panels, reader progress/bookmarks and audit events. Migration `0006_comic_studio_projects.sql` adds private creator workspaces with a structured creative brief, issue count, rights category, reading format and lifecycle status. Creator reads/updates/deletes are owner-scoped; administrators require a trusted `app_metadata.role=admin` claim. Client-editable `user_metadata` must never grant admin privileges.

Recommended next schema additions (review against production before any migration):
- `comic_projects`: creator workspace metadata, project status, selected workflow and source brief.
- `comic_generation_jobs`: stage, provider/model, idempotency key, status, progress, retries, error code and timestamps.
- `comic_generation_outputs`: typed outputs linked to jobs and target entities, including prompt version and asset references.
- `comic_character_bibles`: canonical character description, traits, costume rules and reference asset links.
- `comic_continuity_checks`: machine-readable validation results and creator overrides.
- Versioned JSON schemas for story bible, issue script, scene plan, panel prompt and lettering payload.

## AI pipeline
1. Normalize and validate the creator brief.
2. Generate series bible and arc outline.
3. Generate issue beat sheet and script; run structure and content checks.
4. Extract character/location entities into a canonical bible.
5. Generate scene breakdowns and panel shot lists.
6. Generate artwork with stable character references and prompt/version tracking.
7. Assemble pages and lettering; run reading-order, text-fit and continuity checks.
8. Require creator approval before publication.

Each stage is resumable and stores input/output hashes. Regenerating a panel must not silently overwrite an approved asset; revisions create new versions.

## Rights and safety controls
- Original content and fan-fiction use separate rights categories and publication metadata.
- Fan-fiction is labelled and non-commercial by default; do not enable monetization for it.
- Do not imply official Marvel affiliation or endorsement.
- Validate uploaded/generated files by MIME type, dimensions and size; scan where available.
- Rate-limit generation and apply per-user/project usage budgets.
- Keep audit events for generation, asset replacement, invitations, approvals and publishing.

## Delivery plan
- Slice 1 (started): Studio entry point, project brief UI, explicit provider/storage readiness states.
- Slice 2 (started): Supabase Auth sign-up/sign-in, tab-scoped session refresh, creator profile onboarding, project create/list UI and RLS-protected project storage. Remaining: trusted admin claim provisioning, edit/delete UX and two-account RLS integration tests.
- Slice 3: Server-side story generation adapter, typed schemas, job queue and script editor.
- Slice 4: Character bible and reference-image workflow.
- Slice 5: Image provider adapter, generation worker, private asset pipeline and revisions.
- Slice 6: Panel/page editor, lettering, both reader layouts and automated continuity checks.
- Slice 7: Review/publishing service, reader integration, monitoring and production rollout.

## Current implementation boundary
The current UI prepares a structured brief and can create/list private project records after the Auth and `0006_comic_studio_projects.sql` migrations are enabled. It does not call an AI provider, upload artwork or publish content. Project persistence is not operational until the migration is applied to the selected Supabase project. Those capabilities must only be enabled after their secure backend integrations and tests exist.
