-- MARVELVERSE Comics: Supabase Auth ownership, RLS, and public-reader policies.
-- Apply after 0001_comics_core.sql in a Supabase project.
-- All creator writes are authenticated and series-scoped; published reading is public.

BEGIN;

-- Bind application identities to Supabase Auth users.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'creator_profiles_user_auth_fk') THEN
    ALTER TABLE public.creator_profiles
      ADD CONSTRAINT creator_profiles_user_auth_fk
      FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'comic_assets_owner_auth_fk') THEN
    ALTER TABLE public.comic_assets
      ADD CONSTRAINT comic_assets_owner_auth_fk
      FOREIGN KEY (owner_user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'comic_series_owner_auth_fk') THEN
    ALTER TABLE public.comic_series
      ADD CONSTRAINT comic_series_owner_auth_fk
      FOREIGN KEY (owner_user_id) REFERENCES auth.users(id) ON DELETE RESTRICT;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'creator_memberships_user_auth_fk') THEN
    ALTER TABLE public.creator_memberships
      ADD CONSTRAINT creator_memberships_user_auth_fk
      FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'creator_memberships_inviter_auth_fk') THEN
    ALTER TABLE public.creator_memberships
      ADD CONSTRAINT creator_memberships_inviter_auth_fk
      FOREIGN KEY (invited_by_user_id) REFERENCES auth.users(id) ON DELETE RESTRICT;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'comic_progress_user_auth_fk') THEN
    ALTER TABLE public.comic_reading_progress
      ADD CONSTRAINT comic_progress_user_auth_fk
      FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'comic_bookmarks_user_auth_fk') THEN
    ALTER TABLE public.comic_bookmarks
      ADD CONSTRAINT comic_bookmarks_user_auth_fk
      FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'comic_audit_actor_auth_fk') THEN
    ALTER TABLE public.comic_audit_events
      ADD CONSTRAINT comic_audit_actor_auth_fk
      FOREIGN KEY (actor_user_id) REFERENCES auth.users(id) ON DELETE RESTRICT;
  END IF;
END $$;

-- SECURITY DEFINER avoids recursive RLS evaluation when policies inspect memberships.
CREATE OR REPLACE FUNCTION public.has_comic_series_role(
  target_series_id UUID,
  allowed_roles TEXT[]
)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.creator_memberships membership
    WHERE membership.series_id = target_series_id
      AND membership.user_id = (SELECT auth.uid())
      AND membership.role = ANY(allowed_roles)
  );
$$;

REVOKE ALL ON FUNCTION public.has_comic_series_role(UUID, TEXT[]) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.has_comic_series_role(UUID, TEXT[]) TO anon, authenticated;

-- The creator who owns a series is automatically its owner member.
CREATE OR REPLACE FUNCTION public.bootstrap_comic_series_owner()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  INSERT INTO public.creator_memberships (series_id, user_id, role, invited_by_user_id)
  VALUES (NEW.id, NEW.owner_user_id, 'owner', NEW.owner_user_id)
  ON CONFLICT (series_id, user_id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS comic_series_bootstrap_owner ON public.comic_series;
CREATE TRIGGER comic_series_bootstrap_owner
AFTER INSERT ON public.comic_series
FOR EACH ROW EXECUTE FUNCTION public.bootstrap_comic_series_owner();

-- Enable RLS on every table that contains private creator or reader data.
ALTER TABLE public.creator_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.creator_memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.comic_assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.comic_series ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.comic_arcs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.comic_issues ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.comic_pages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.comic_panels ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.comic_reading_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.comic_bookmarks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.comic_audit_events ENABLE ROW LEVEL SECURITY;

-- Creator profiles are private until a deliberate public-profile API is designed.
-- Do not expose raw Auth user UUIDs or private profile fields to anonymous readers.
DROP POLICY IF EXISTS creator_profiles_public_read ON public.creator_profiles;
DROP POLICY IF EXISTS creator_profiles_self_read ON public.creator_profiles;
DROP POLICY IF EXISTS creator_profiles_self_insert ON public.creator_profiles;
DROP POLICY IF EXISTS creator_profiles_self_update ON public.creator_profiles;
DROP POLICY IF EXISTS creator_profiles_self_delete ON public.creator_profiles;
CREATE POLICY creator_profiles_self_read ON public.creator_profiles FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));
REVOKE SELECT ON public.creator_profiles FROM anon;
CREATE POLICY creator_profiles_self_insert ON public.creator_profiles FOR INSERT TO authenticated WITH CHECK (user_id = (SELECT auth.uid()));
CREATE POLICY creator_profiles_self_update ON public.creator_profiles FOR UPDATE TO authenticated USING (user_id = (SELECT auth.uid())) WITH CHECK (user_id = (SELECT auth.uid()));
CREATE POLICY creator_profiles_self_delete ON public.creator_profiles FOR DELETE TO authenticated USING (user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS comic_assets_read ON public.comic_assets;
DROP POLICY IF EXISTS comic_assets_insert_own ON public.comic_assets;
DROP POLICY IF EXISTS comic_assets_update_own ON public.comic_assets;
DROP POLICY IF EXISTS comic_assets_delete_own ON public.comic_assets;
CREATE POLICY comic_assets_read ON public.comic_assets FOR SELECT TO anon, authenticated
  USING (
    owner_user_id = (SELECT auth.uid())
    OR (
      visibility = 'published'
      AND (
        EXISTS (
          SELECT 1 FROM public.comic_series s
          WHERE s.cover_asset_id = comic_assets.id AND s.status = 'published'
        )
        OR EXISTS (
          SELECT 1 FROM public.comic_issues i
          JOIN public.comic_series s ON s.id = i.series_id
          WHERE i.cover_asset_id = comic_assets.id AND i.status = 'published' AND s.status = 'published'
        )
        OR EXISTS (
          SELECT 1 FROM public.comic_pages p
          JOIN public.comic_issues i ON i.id = p.issue_id
          JOIN public.comic_series s ON s.id = i.series_id
          WHERE p.asset_id = comic_assets.id AND i.status = 'published' AND s.status = 'published'
        )
      )
    )
  );
CREATE POLICY comic_assets_insert_own ON public.comic_assets FOR INSERT TO authenticated
  WITH CHECK (owner_user_id = (SELECT auth.uid()) AND visibility = 'private');
CREATE POLICY comic_assets_update_own ON public.comic_assets FOR UPDATE TO authenticated
  USING (owner_user_id = (SELECT auth.uid())) WITH CHECK (owner_user_id = (SELECT auth.uid()));
CREATE POLICY comic_assets_delete_own ON public.comic_assets FOR DELETE TO authenticated
  USING (owner_user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS comic_series_read ON public.comic_series;
DROP POLICY IF EXISTS comic_series_insert_owner ON public.comic_series;
DROP POLICY IF EXISTS comic_series_update_owner_editor ON public.comic_series;
DROP POLICY IF EXISTS comic_series_delete_owner ON public.comic_series;
CREATE POLICY comic_series_read ON public.comic_series FOR SELECT TO anon, authenticated
  USING (status = 'published' OR owner_user_id = (SELECT auth.uid())
    OR public.has_comic_series_role(id, ARRAY['owner','editor','contributor','viewer']));
CREATE POLICY comic_series_insert_owner ON public.comic_series FOR INSERT TO authenticated
  WITH CHECK (owner_user_id = (SELECT auth.uid()) AND status = 'draft');
CREATE POLICY comic_series_update_owner_editor ON public.comic_series FOR UPDATE TO authenticated
  USING (public.has_comic_series_role(id, ARRAY['owner','editor']))
  WITH CHECK (public.has_comic_series_role(id, ARRAY['owner','editor']));
CREATE POLICY comic_series_delete_owner ON public.comic_series FOR DELETE TO authenticated
  USING (public.has_comic_series_role(id, ARRAY['owner']));

DROP POLICY IF EXISTS comic_memberships_read ON public.creator_memberships;
DROP POLICY IF EXISTS comic_memberships_owner_manage ON public.creator_memberships;
CREATE POLICY comic_memberships_read ON public.creator_memberships FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()) OR public.has_comic_series_role(series_id, ARRAY['owner']));
CREATE POLICY comic_memberships_owner_manage ON public.creator_memberships FOR ALL TO authenticated
  USING (public.has_comic_series_role(series_id, ARRAY['owner']))
  WITH CHECK (public.has_comic_series_role(series_id, ARRAY['owner']) AND role <> 'owner');

DROP POLICY IF EXISTS comic_arcs_read ON public.comic_arcs;
DROP POLICY IF EXISTS comic_arcs_manage ON public.comic_arcs;
CREATE POLICY comic_arcs_read ON public.comic_arcs FOR SELECT TO anon, authenticated
  USING (EXISTS (SELECT 1 FROM public.comic_series s WHERE s.id = series_id AND s.status = 'published')
    OR public.has_comic_series_role(series_id, ARRAY['owner','editor','contributor','viewer']));
CREATE POLICY comic_arcs_manage ON public.comic_arcs FOR ALL TO authenticated
  USING (public.has_comic_series_role(series_id, ARRAY['owner','editor']))
  WITH CHECK (public.has_comic_series_role(series_id, ARRAY['owner','editor']));

DROP POLICY IF EXISTS comic_issues_read ON public.comic_issues;
DROP POLICY IF EXISTS comic_issues_manage ON public.comic_issues;
CREATE POLICY comic_issues_read ON public.comic_issues FOR SELECT TO anon, authenticated
  USING ((status = 'published' AND EXISTS (
      SELECT 1 FROM public.comic_series s WHERE s.id = series_id AND s.status = 'published'
    )) OR public.has_comic_series_role(series_id, ARRAY['owner','editor','contributor','viewer']));
CREATE POLICY comic_issues_manage ON public.comic_issues FOR ALL TO authenticated
  USING (public.has_comic_series_role(series_id, ARRAY['owner','editor']))
  WITH CHECK (public.has_comic_series_role(series_id, ARRAY['owner','editor']));

DROP POLICY IF EXISTS comic_pages_read ON public.comic_pages;
DROP POLICY IF EXISTS comic_pages_manage ON public.comic_pages;
CREATE POLICY comic_pages_read ON public.comic_pages FOR SELECT TO anon, authenticated
  USING (EXISTS (
    SELECT 1 FROM public.comic_issues i
    JOIN public.comic_series s ON s.id = i.series_id
    WHERE i.id = issue_id AND i.status = 'published' AND s.status = 'published'
  ) OR EXISTS (
    SELECT 1 FROM public.comic_issues i
    WHERE i.id = issue_id AND public.has_comic_series_role(i.series_id, ARRAY['owner','editor','contributor','viewer'])
  ));
CREATE POLICY comic_pages_manage ON public.comic_pages FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.comic_issues i WHERE i.id = issue_id
    AND public.has_comic_series_role(i.series_id, ARRAY['owner','editor'])))
  WITH CHECK (EXISTS (SELECT 1 FROM public.comic_issues i WHERE i.id = issue_id
    AND public.has_comic_series_role(i.series_id, ARRAY['owner','editor'])));

DROP POLICY IF EXISTS comic_panels_read ON public.comic_panels;
DROP POLICY IF EXISTS comic_panels_manage ON public.comic_panels;
CREATE POLICY comic_panels_read ON public.comic_panels FOR SELECT TO anon, authenticated
  USING (EXISTS (
    SELECT 1 FROM public.comic_pages p
    JOIN public.comic_issues i ON i.id = p.issue_id
    JOIN public.comic_series s ON s.id = i.series_id
    WHERE p.id = page_id AND i.status = 'published' AND s.status = 'published'
  ) OR EXISTS (
    SELECT 1 FROM public.comic_pages p JOIN public.comic_issues i ON i.id = p.issue_id
    WHERE p.id = page_id AND public.has_comic_series_role(i.series_id, ARRAY['owner','editor','contributor','viewer'])
  ));
CREATE POLICY comic_panels_manage ON public.comic_panels FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.comic_pages p JOIN public.comic_issues i ON i.id = p.issue_id
    WHERE p.id = page_id AND public.has_comic_series_role(i.series_id, ARRAY['owner','editor'])))
  WITH CHECK (EXISTS (SELECT 1 FROM public.comic_pages p JOIN public.comic_issues i ON i.id = p.issue_id
    WHERE p.id = page_id AND public.has_comic_series_role(i.series_id, ARRAY['owner','editor'])));

DROP POLICY IF EXISTS comic_progress_self ON public.comic_reading_progress;
CREATE POLICY comic_progress_self ON public.comic_reading_progress FOR ALL TO authenticated
  USING (user_id = (SELECT auth.uid())) WITH CHECK (user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS comic_bookmarks_self ON public.comic_bookmarks;
CREATE POLICY comic_bookmarks_self ON public.comic_bookmarks FOR ALL TO authenticated
  USING (user_id = (SELECT auth.uid())) WITH CHECK (user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS comic_audit_owner_read ON public.comic_audit_events;
CREATE POLICY comic_audit_owner_read ON public.comic_audit_events FOR SELECT TO authenticated
  USING (public.has_comic_series_role(series_id, ARRAY['owner']));
-- No direct client INSERT/UPDATE/DELETE policy for audit events.

-- RLS is the row boundary; grants provide only the operations needed by the client.
GRANT SELECT ON public.comic_assets, public.comic_series,
  public.comic_arcs, public.comic_issues, public.comic_pages, public.comic_panels
  TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.creator_profiles, public.comic_assets,
  public.comic_series, public.creator_memberships, public.comic_arcs, public.comic_issues,
  public.comic_pages, public.comic_panels, public.comic_reading_progress, public.comic_bookmarks
  TO authenticated;
GRANT SELECT ON public.creator_memberships, public.comic_reading_progress,
  public.comic_bookmarks, public.comic_audit_events TO authenticated;

COMMIT;
