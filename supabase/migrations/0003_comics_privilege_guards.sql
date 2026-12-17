-- MARVELVERSE Comics: close client-side privilege escalation paths.
-- Apply after 0002_supabase_auth_rls.sql.

BEGIN;

-- A client may invite/manage non-owner members, but cannot create, alter,
-- transfer, or delete the series' owner membership.
DROP POLICY IF EXISTS comic_memberships_owner_manage ON public.creator_memberships;
CREATE POLICY comic_memberships_owner_insert ON public.creator_memberships
  FOR INSERT TO authenticated
  WITH CHECK (
    role <> 'owner'
    AND public.has_comic_series_role(series_id, ARRAY['owner'])
  );
CREATE POLICY comic_memberships_owner_update ON public.creator_memberships
  FOR UPDATE TO authenticated
  USING (
    role <> 'owner'
    AND public.has_comic_series_role(series_id, ARRAY['owner'])
  )
  WITH CHECK (
    role <> 'owner'
    AND public.has_comic_series_role(series_id, ARRAY['owner'])
  );
CREATE POLICY comic_memberships_owner_delete ON public.creator_memberships
  FOR DELETE TO authenticated
  USING (
    role <> 'owner'
    AND public.has_comic_series_role(series_id, ARRAY['owner'])
  );

CREATE OR REPLACE FUNCTION public.guard_comic_membership_mutation()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  -- The service role is server-only and may run audited administrative workflows.
  IF auth.role() = 'service_role' THEN
    IF TG_OP = 'DELETE' THEN RETURN OLD; ELSE RETURN NEW; END IF;
  END IF;

  IF TG_OP = 'UPDATE' THEN
    IF NEW.series_id IS DISTINCT FROM OLD.series_id
       OR NEW.user_id IS DISTINCT FROM OLD.user_id THEN
      RAISE EXCEPTION 'Membership identity cannot be changed';
    END IF;
    IF OLD.role = 'owner' OR NEW.role = 'owner' THEN
      RAISE EXCEPTION 'Owner membership cannot be changed from the client';
    END IF;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    IF OLD.role = 'owner' AND pg_trigger_depth() <= 1 THEN
      RAISE EXCEPTION 'Owner membership cannot be deleted directly';
    END IF;
    RETURN OLD;
  ELSIF TG_OP = 'INSERT' THEN
    IF NEW.role = 'owner' AND pg_trigger_depth() <= 1 THEN
      RAISE EXCEPTION 'Owner membership is created only by the series bootstrap trigger';
    END IF;
    RETURN NEW;
  END IF;
  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS guard_comic_membership_mutation ON public.creator_memberships;
CREATE TRIGGER guard_comic_membership_mutation
BEFORE INSERT OR UPDATE OR DELETE ON public.creator_memberships
FOR EACH ROW EXECUTE FUNCTION public.guard_comic_membership_mutation();

-- Editors can update editorial metadata, but only the owner can transfer
-- ownership, change rights/monetization classification, or publish a series.
CREATE OR REPLACE FUNCTION public.guard_comic_series_update()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  -- Never expose the service-role credential to the browser.
  IF auth.role() = 'service_role' THEN RETURN NEW; END IF;

  IF NEW.owner_user_id IS DISTINCT FROM OLD.owner_user_id THEN
    RAISE EXCEPTION 'Series ownership transfer requires a trusted server workflow';
  END IF;

  IF (
    (NEW.status IS DISTINCT FROM OLD.status
      AND (NEW.status = 'published' OR OLD.status = 'published'))
    OR NEW.published_at IS DISTINCT FROM OLD.published_at
  ) THEN
    RAISE EXCEPTION 'Publishing and unpublishing require the trusted server workflow';
  END IF;

  IF (
    NEW.status IS DISTINCT FROM OLD.status
    OR NEW.content_category IS DISTINCT FROM OLD.content_category
    OR NEW.rights_holder IS DISTINCT FROM OLD.rights_holder
    OR NEW.rights_statement IS DISTINCT FROM OLD.rights_statement
    OR NEW.rights_verified_at IS DISTINCT FROM OLD.rights_verified_at
    OR NEW.is_monetizable IS DISTINCT FROM OLD.is_monetizable
    OR NEW.published_at IS DISTINCT FROM OLD.published_at
  ) AND NOT public.has_comic_series_role(OLD.id, ARRAY['owner']) THEN
    RAISE EXCEPTION 'Only the series owner can change publication or rights settings';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS guard_comic_series_update ON public.comic_series;
CREATE TRIGGER guard_comic_series_update
BEFORE UPDATE ON public.comic_series
FOR EACH ROW EXECUTE FUNCTION public.guard_comic_series_update();

-- Asset visibility and processing state are controlled by a trusted publishing
-- pipeline, never by a browser client. Storage identity is immutable as well.
CREATE OR REPLACE FUNCTION public.guard_comic_issue_update()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  IF auth.role() = 'service_role' THEN RETURN NEW; END IF;

  IF TG_OP = 'INSERT' THEN
    IF NEW.status = 'published' OR NEW.published_at IS NOT NULL THEN
      RAISE EXCEPTION 'Issue publishing requires the trusted server workflow';
    END IF;
    RETURN NEW;
  END IF;

  IF (
    NEW.status IS DISTINCT FROM OLD.status
      AND (NEW.status = 'published' OR OLD.status = 'published')
  ) OR NEW.published_at IS DISTINCT FROM OLD.published_at THEN
    RAISE EXCEPTION 'Issue publishing and unpublishing require the trusted server workflow';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS guard_comic_issue_update ON public.comic_issues;
CREATE TRIGGER guard_comic_issue_update
BEFORE INSERT OR UPDATE ON public.comic_issues
FOR EACH ROW EXECUTE FUNCTION public.guard_comic_issue_update();

CREATE OR REPLACE FUNCTION public.guard_comic_asset_update()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  -- Publishing and asset processing are trusted server-side workflows only.
  IF auth.role() = 'service_role' THEN RETURN NEW; END IF;

  RAISE EXCEPTION 'Asset metadata and lifecycle updates require the trusted server workflow';
END;
$$;

DROP TRIGGER IF EXISTS guard_comic_asset_update ON public.comic_assets;
CREATE TRIGGER guard_comic_asset_update
BEFORE UPDATE ON public.comic_assets
FOR EACH ROW EXECUTE FUNCTION public.guard_comic_asset_update();

-- Browser clients can create only pending private assets in the dedicated bucket.
DROP POLICY IF EXISTS comic_assets_insert_own ON public.comic_assets;
CREATE POLICY comic_assets_insert_own ON public.comic_assets
FOR INSERT TO authenticated
WITH CHECK (
  owner_user_id = (SELECT auth.uid())
  AND storage_provider = 'supabase'
  AND bucket_name = 'comics-artwork'
  AND visibility = 'private'
  AND processing_status = 'pending'
);

-- Browser clients cannot mutate metadata after insertion. The trusted server
-- workflow validates, processes, and promotes assets.
REVOKE UPDATE ON public.comic_assets FROM authenticated;

COMMIT;
