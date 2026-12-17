-- MARVELVERSE Comics: creator profiles are provisioned by the authenticated
-- creator-onboarding flow, not by a project-wide auth.users trigger.
-- This migration intentionally contains no global Auth trigger. The authenticated
-- user may insert only their own profile under the self-insert RLS policy in 0002.
BEGIN;

-- Defensive cleanup for environments where an earlier draft of this migration
-- may have been applied manually before the migration sequence was finalized.
DROP TRIGGER IF EXISTS on_auth_user_created_comic_profile ON auth.users;
DROP FUNCTION IF EXISTS public.bootstrap_comic_creator_profile();

COMMIT;
