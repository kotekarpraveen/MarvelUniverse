-- Run in the Supabase SQL Editor after migrations 0001–0005.
-- These checks validate that expected security objects exist; they do not
-- replace authenticated-user authorization tests in a staging project.

DO $$
DECLARE
  table_name TEXT;
  expected_tables TEXT[] := ARRAY[
    'creator_profiles', 'creator_memberships', 'comic_assets', 'comic_series',
    'comic_arcs', 'comic_issues', 'comic_pages', 'comic_panels',
    'comic_reading_progress', 'comic_bookmarks', 'comic_audit_events'
  ];
BEGIN
  FOREACH table_name IN ARRAY expected_tables LOOP
    IF NOT EXISTS (
      SELECT 1 FROM pg_class c
      JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE n.nspname = 'public' AND c.relname = table_name AND c.relrowsecurity
    ) THEN
      RAISE EXCEPTION 'RLS is not enabled on public.%', table_name;
    END IF;
  END LOOP;

  IF NOT EXISTS (
    SELECT 1 FROM storage.buckets
    WHERE id = 'comics-artwork'
      AND name = 'comics-artwork'
      AND public = false
      AND file_size_limit = 52428800
      AND allowed_mime_types @> ARRAY['image/jpeg','image/png','image/webp','image/avif']
  ) THEN
    RAISE EXCEPTION 'Private comics-artwork bucket is missing or misconfigured';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects'
      AND policyname = 'comics_artwork_read_published_or_owned'
  ) THEN
    RAISE EXCEPTION 'Storage read policy is missing';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects'
      AND policyname = 'comics_artwork_insert_owned_private'
  ) THEN
    RAISE EXCEPTION 'Storage upload policy is missing';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects'
      AND policyname = 'comics_artwork_delete_owned_private'
  ) THEN
    RAISE EXCEPTION 'Storage delete policy is missing';
  END IF;

  IF EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'comic_audit_events'
      AND cmd IN ('INSERT', 'UPDATE', 'DELETE', 'ALL')
  ) THEN
    RAISE EXCEPTION 'Direct client write policy exists on comic_audit_events';
  END IF;

  IF has_table_privilege('authenticated', 'public.comic_assets', 'UPDATE') THEN
    RAISE EXCEPTION 'Authenticated clients still have UPDATE privilege on comic_assets';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger
    WHERE tgname = 'guard_comic_issue_update' AND NOT tgisinternal
  ) THEN
    RAISE EXCEPTION 'Issue publishing guard trigger is missing';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger
    WHERE tgname = 'guard_comic_asset_update' AND NOT tgisinternal
  ) THEN
    RAISE EXCEPTION 'Asset lifecycle guard trigger is missing';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger
    WHERE tgname = 'on_auth_user_created_comic_profile' AND NOT tgisinternal
  ) THEN
    RAISE EXCEPTION 'Creator profile bootstrap trigger is missing';
  END IF;

  RAISE NOTICE 'MARVELVERSE Comics schema, RLS, and Storage smoke checks passed.';
END;
$$;
