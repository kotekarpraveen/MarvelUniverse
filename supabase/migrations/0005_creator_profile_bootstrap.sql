-- MARVELVERSE Comics: automatically provision a creator profile for each Auth user.
-- Apply after migrations 0001-0004.

BEGIN;

CREATE OR REPLACE FUNCTION public.bootstrap_comic_creator_profile()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  desired_handle TEXT;
  desired_name TEXT;
  fallback_handle TEXT;
BEGIN
  desired_handle := lower(regexp_replace(
    coalesce(NEW.raw_user_meta_data ->> 'handle', ''),
    '[^a-zA-Z0-9_]',
    '',
    'g'
  ));

  IF char_length(desired_handle) NOT BETWEEN 3 AND 30 THEN
    desired_handle := '';
  END IF;

  desired_name := left(trim(coalesce(
    nullif(NEW.raw_user_meta_data ->> 'display_name', ''),
    nullif(split_part(coalesce(NEW.email, ''), '@', 1), ''),
    'Creator'
  )), 80);

  IF char_length(desired_name) = 0 THEN
    desired_name := 'Creator';
  END IF;

  fallback_handle := 'creator_' || left(replace(NEW.id::text, '-', ''), 12);

  BEGIN
    INSERT INTO public.creator_profiles (user_id, handle, display_name)
    VALUES (
      NEW.id,
      coalesce(nullif(desired_handle, ''), fallback_handle),
      desired_name
    )
    ON CONFLICT (user_id) DO NOTHING;
  EXCEPTION WHEN unique_violation THEN
    -- A requested handle may already belong to another creator.
    INSERT INTO public.creator_profiles (user_id, handle, display_name)
    VALUES (NEW.id, fallback_handle, desired_name)
    ON CONFLICT (user_id) DO NOTHING;
  END;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created_comic_profile ON auth.users;
CREATE TRIGGER on_auth_user_created_comic_profile
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.bootstrap_comic_creator_profile();

COMMIT;
