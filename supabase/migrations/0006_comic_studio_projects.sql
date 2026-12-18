-- MARVELVERSE AI Comic Studio: persistent creator workspaces.
-- Apply only after 0001-0005_comics_* foundation migrations have been reviewed
-- and approved for the target Supabase project. This file does not apply itself.

BEGIN;

CREATE TABLE IF NOT EXISTS public.comic_studio_projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  content_category TEXT NOT NULL DEFAULT 'original',
  reading_format TEXT NOT NULL DEFAULT 'both',
  genre TEXT NOT NULL DEFAULT 'Cosmic sci-fi',
  premise TEXT NOT NULL DEFAULT '',
  lead_character TEXT NOT NULL DEFAULT '',
  planned_issue_count INTEGER NOT NULL DEFAULT 3,
  status TEXT NOT NULL DEFAULT 'brief',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT comic_studio_project_title CHECK (char_length(title) BETWEEN 1 AND 160),
  CONSTRAINT comic_studio_project_category CHECK (content_category IN ('original', 'fan_fiction')),
  CONSTRAINT comic_studio_project_format CHECK (reading_format IN ('page', 'vertical', 'both')),
  CONSTRAINT comic_studio_project_genre CHECK (char_length(genre) BETWEEN 1 AND 80),
  CONSTRAINT comic_studio_project_premise CHECK (char_length(premise) <= 10000),
  CONSTRAINT comic_studio_project_character CHECK (char_length(lead_character) <= 120),
  CONSTRAINT comic_studio_project_issue_count CHECK (planned_issue_count BETWEEN 1 AND 24),
  CONSTRAINT comic_studio_project_status CHECK (
    status IN ('brief', 'story_draft', 'story_ready', 'in_production', 'review', 'published', 'archived')
  )
);

CREATE INDEX IF NOT EXISTS comic_studio_projects_owner_updated_idx
  ON public.comic_studio_projects (owner_user_id, updated_at DESC);

ALTER TABLE public.comic_studio_projects ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.comic_studio_projects FROM PUBLIC, anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.comic_studio_projects TO authenticated;

DROP POLICY IF EXISTS comic_studio_projects_select_member ON public.comic_studio_projects;
CREATE POLICY comic_studio_projects_select_member
ON public.comic_studio_projects
FOR SELECT TO authenticated
USING (
  owner_user_id = (SELECT auth.uid())
  OR (SELECT auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
);

DROP POLICY IF EXISTS comic_studio_projects_insert_owner ON public.comic_studio_projects;
CREATE POLICY comic_studio_projects_insert_owner
ON public.comic_studio_projects
FOR INSERT TO authenticated
WITH CHECK (owner_user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS comic_studio_projects_update_owner_or_admin ON public.comic_studio_projects;
CREATE POLICY comic_studio_projects_update_owner_or_admin
ON public.comic_studio_projects
FOR UPDATE TO authenticated
USING (
  owner_user_id = (SELECT auth.uid())
  OR (SELECT auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
)
WITH CHECK (
  owner_user_id = (SELECT auth.uid())
  OR (SELECT auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
);

DROP POLICY IF EXISTS comic_studio_projects_delete_owner_or_admin ON public.comic_studio_projects;
CREATE POLICY comic_studio_projects_delete_owner_or_admin
ON public.comic_studio_projects
FOR DELETE TO authenticated
USING (
  owner_user_id = (SELECT auth.uid())
  OR (SELECT auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
);

CREATE OR REPLACE FUNCTION public.set_comic_studio_project_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS set_comic_studio_project_updated_at ON public.comic_studio_projects;
CREATE TRIGGER set_comic_studio_project_updated_at
BEFORE INSERT OR UPDATE ON public.comic_studio_projects
FOR EACH ROW EXECUTE FUNCTION public.set_comic_studio_project_updated_at();

CREATE OR REPLACE FUNCTION public.guard_comic_studio_project_update()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  IF auth.role() = 'service_role' THEN RETURN NEW; END IF;

  IF TG_OP = 'INSERT' THEN
    IF NEW.status <> 'brief' THEN
      RAISE EXCEPTION 'New projects must start in brief status';
    END IF;
    RETURN NEW;
  END IF;

  IF NEW.owner_user_id IS DISTINCT FROM OLD.owner_user_id THEN
    RAISE EXCEPTION 'Project ownership transfer requires a trusted server workflow';
  END IF;

  IF (NEW.status = 'published' OR OLD.status = 'published') AND NEW.status IS DISTINCT FROM OLD.status THEN
    RAISE EXCEPTION 'Publishing requires the trusted server workflow';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS guard_comic_studio_project_update ON public.comic_studio_projects;
CREATE TRIGGER guard_comic_studio_project_update
BEFORE INSERT OR UPDATE ON public.comic_studio_projects
FOR EACH ROW EXECUTE FUNCTION public.guard_comic_studio_project_update();

COMMENT ON TABLE public.comic_studio_projects IS
  'Private AI Comic Studio project briefs. Admin access requires a trusted app_metadata.role=admin claim; never use user-editable user_metadata for authorization.';

COMMIT;
