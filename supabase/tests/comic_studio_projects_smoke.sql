-- Smoke checks for the AI Comic Studio project workspace.
-- Run after 0006_comic_studio_projects.sql has been applied.

DO $$
DECLARE
  table_oid REGCLASS := to_regclass('public.comic_studio_projects');
BEGIN
  IF table_oid IS NULL THEN
    RAISE EXCEPTION 'Missing public.comic_studio_projects';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_class
    WHERE oid = table_oid AND relrowsecurity = true
  ) THEN
    RAISE EXCEPTION 'RLS is not enabled on comic_studio_projects';
  END IF;

  IF has_table_privilege('anon', table_oid, 'SELECT') THEN
    RAISE EXCEPTION 'Anonymous role unexpectedly has SELECT on comic_studio_projects';
  END IF;

  IF NOT has_table_privilege('authenticated', table_oid, 'SELECT')
     OR NOT has_table_privilege('authenticated', table_oid, 'INSERT')
     OR NOT has_table_privilege('authenticated', table_oid, 'UPDATE')
     OR NOT has_table_privilege('authenticated', table_oid, 'DELETE') THEN
    RAISE EXCEPTION 'Authenticated role is missing required project table grants';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'comic_studio_projects'
      AND policyname = 'comic_studio_projects_select_member'
  ) OR NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'comic_studio_projects'
      AND policyname = 'comic_studio_projects_insert_owner'
  ) OR NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'comic_studio_projects'
      AND policyname = 'comic_studio_projects_update_owner_or_admin'
  ) OR NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'comic_studio_projects'
      AND policyname = 'comic_studio_projects_delete_owner_or_admin'
  ) THEN
    RAISE EXCEPTION 'One or more comic_studio_projects RLS policies are missing';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger
    WHERE tgrelid = table_oid
      AND tgname = 'guard_comic_studio_project_update'
      AND NOT tgisinternal
      AND (tgtype & 4) = 4  -- fires on INSERT
      AND (tgtype & 16) = 16 -- fires on UPDATE
  ) THEN
    RAISE EXCEPTION 'Missing project ownership/publication guard trigger';
  END IF;

  RAISE NOTICE 'MARVELVERSE AI Comic Studio project workspace smoke checks passed.';
END $$;
