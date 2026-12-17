-- MARVELVERSE Comics core schema
-- PostgreSQL 13+. Provider-specific auth FKs and RLS policies are intentionally
-- deferred until the identity provider is selected and configured.

BEGIN;

CREATE TABLE IF NOT EXISTS creator_profiles (
  user_id UUID PRIMARY KEY,
  handle TEXT NOT NULL UNIQUE,
  display_name TEXT NOT NULL,
  bio TEXT NOT NULL DEFAULT '',
  avatar_asset_id UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT creator_handle_format CHECK (handle ~ '^[a-zA-Z0-9_]{3,30}$'),
  CONSTRAINT creator_display_name_length CHECK (char_length(display_name) BETWEEN 1 AND 80),
  CONSTRAINT creator_bio_length CHECK (char_length(bio) <= 1000)
);

CREATE TABLE IF NOT EXISTS comic_assets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_user_id UUID NOT NULL,
  storage_provider TEXT NOT NULL,
  bucket_name TEXT NOT NULL,
  object_key TEXT NOT NULL UNIQUE,
  mime_type TEXT NOT NULL,
  byte_size BIGINT NOT NULL,
  width_px INTEGER,
  height_px INTEGER,
  checksum_sha256 TEXT,
  visibility TEXT NOT NULL DEFAULT 'private',
  processing_status TEXT NOT NULL DEFAULT 'pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT comic_asset_provider CHECK (storage_provider IN ('supabase', 's3_compatible', 'vercel_blob')),
  CONSTRAINT comic_asset_mime CHECK (mime_type IN ('image/jpeg', 'image/png', 'image/webp', 'image/avif')),
  CONSTRAINT comic_asset_size CHECK (byte_size > 0 AND byte_size <= 52428800),
  CONSTRAINT comic_asset_dimensions CHECK (
    (width_px IS NULL OR width_px BETWEEN 1 AND 20000) AND
    (height_px IS NULL OR height_px BETWEEN 1 AND 20000)
  ),
  CONSTRAINT comic_asset_visibility CHECK (visibility IN ('private', 'published')),
  CONSTRAINT comic_asset_processing CHECK (processing_status IN ('pending', 'processing', 'ready', 'rejected'))
);

CREATE TABLE IF NOT EXISTS comic_series (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  synopsis TEXT NOT NULL DEFAULT '',
  content_category TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft',
  owner_user_id UUID NOT NULL,
  cover_asset_id UUID REFERENCES comic_assets(id) ON DELETE SET NULL,
  rights_holder TEXT,
  rights_statement TEXT,
  rights_verified_at TIMESTAMPTZ,
  is_monetizable BOOLEAN NOT NULL DEFAULT false,
  published_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT comic_series_slug CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  CONSTRAINT comic_series_title CHECK (char_length(title) BETWEEN 1 AND 160),
  CONSTRAINT comic_series_synopsis CHECK (char_length(synopsis) <= 5000),
  CONSTRAINT comic_series_category CHECK (content_category IN ('original', 'fan_fiction')),
  CONSTRAINT comic_series_status CHECK (status IN ('draft', 'review', 'scheduled', 'published', 'archived')),
  CONSTRAINT comic_series_fanfiction_noncommercial CHECK (
    content_category <> 'fan_fiction' OR is_monetizable = false
  ),
  CONSTRAINT comic_series_published_metadata CHECK (
    status <> 'published' OR (
      published_at IS NOT NULL AND
      rights_holder IS NOT NULL AND
      rights_statement IS NOT NULL
    )
  )
);

CREATE TABLE IF NOT EXISTS creator_memberships (
  series_id UUID NOT NULL REFERENCES comic_series(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  role TEXT NOT NULL,
  invited_by_user_id UUID NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (series_id, user_id),
  CONSTRAINT creator_membership_role CHECK (role IN ('owner', 'editor', 'contributor', 'viewer'))
);

CREATE TABLE IF NOT EXISTS comic_arcs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  series_id UUID NOT NULL REFERENCES comic_series(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  synopsis TEXT NOT NULL DEFAULT '',
  arc_number INTEGER NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (series_id, arc_number),
  CONSTRAINT comic_arc_number CHECK (arc_number > 0),
  CONSTRAINT comic_arc_title CHECK (char_length(title) BETWEEN 1 AND 160)
);

CREATE TABLE IF NOT EXISTS comic_issues (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  series_id UUID NOT NULL REFERENCES comic_series(id) ON DELETE CASCADE,
  arc_id UUID REFERENCES comic_arcs(id) ON DELETE SET NULL,
  issue_number INTEGER NOT NULL,
  slug TEXT NOT NULL,
  title TEXT NOT NULL,
  synopsis TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'draft',
  cover_asset_id UUID REFERENCES comic_assets(id) ON DELETE SET NULL,
  reading_direction TEXT NOT NULL DEFAULT 'ltr',
  scheduled_at TIMESTAMPTZ,
  published_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (series_id, issue_number),
  UNIQUE (series_id, slug),
  CONSTRAINT comic_issue_number CHECK (issue_number > 0),
  CONSTRAINT comic_issue_status CHECK (status IN ('draft', 'review', 'scheduled', 'published', 'archived')),
  CONSTRAINT comic_issue_direction CHECK (reading_direction IN ('ltr', 'rtl')),
  CONSTRAINT comic_issue_title CHECK (char_length(title) BETWEEN 1 AND 160),
  CONSTRAINT comic_issue_published_date CHECK (status <> 'published' OR published_at IS NOT NULL)
);

CREATE TABLE IF NOT EXISTS comic_pages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  issue_id UUID NOT NULL REFERENCES comic_issues(id) ON DELETE CASCADE,
  asset_id UUID NOT NULL REFERENCES comic_assets(id) ON DELETE RESTRICT,
  page_number INTEGER NOT NULL,
  alt_text TEXT NOT NULL DEFAULT '',
  width_px INTEGER,
  height_px INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (issue_id, page_number),
  CONSTRAINT comic_page_number CHECK (page_number > 0),
  CONSTRAINT comic_page_alt_text CHECK (char_length(alt_text) <= 500)
);

CREATE TABLE IF NOT EXISTS comic_panels (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  page_id UUID NOT NULL REFERENCES comic_pages(id) ON DELETE CASCADE,
  panel_number INTEGER NOT NULL,
  x_percent NUMERIC(6,3) NOT NULL,
  y_percent NUMERIC(6,3) NOT NULL,
  width_percent NUMERIC(6,3) NOT NULL,
  height_percent NUMERIC(6,3) NOT NULL,
  narration_order INTEGER NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (page_id, panel_number),
  UNIQUE (page_id, narration_order),
  CONSTRAINT comic_panel_number CHECK (panel_number > 0),
  CONSTRAINT comic_panel_position CHECK (
    x_percent >= 0 AND y_percent >= 0 AND
    width_percent > 0 AND height_percent > 0 AND
    x_percent + width_percent <= 100 AND
    y_percent + height_percent <= 100
  ),
  CONSTRAINT comic_panel_order CHECK (narration_order > 0)
);

CREATE TABLE IF NOT EXISTS comic_reading_progress (
  user_id UUID NOT NULL,
  issue_id UUID NOT NULL REFERENCES comic_issues(id) ON DELETE CASCADE,
  page_number INTEGER NOT NULL DEFAULT 1,
  scroll_percent NUMERIC(5,2) NOT NULL DEFAULT 0,
  completed_at TIMESTAMPTZ,
  last_read_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, issue_id),
  CONSTRAINT comic_progress_page CHECK (page_number > 0),
  CONSTRAINT comic_progress_scroll CHECK (scroll_percent BETWEEN 0 AND 100)
);

CREATE TABLE IF NOT EXISTS comic_bookmarks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  issue_id UUID NOT NULL REFERENCES comic_issues(id) ON DELETE CASCADE,
  page_number INTEGER NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT comic_bookmark_page CHECK (page_number > 0),
  CONSTRAINT comic_bookmark_note CHECK (char_length(note) <= 500)
);

CREATE TABLE IF NOT EXISTS comic_audit_events (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  actor_user_id UUID NOT NULL,
  series_id UUID REFERENCES comic_series(id) ON DELETE SET NULL,
  issue_id UUID REFERENCES comic_issues(id) ON DELETE SET NULL,
  event_type TEXT NOT NULL,
  event_data JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT comic_audit_event_type CHECK (
    event_type IN ('series_created', 'series_updated', 'membership_changed',
      'rights_updated', 'issue_created', 'issue_updated', 'issue_published',
      'issue_unpublished', 'asset_uploaded', 'asset_rejected')
  )
);

CREATE INDEX IF NOT EXISTS comic_series_public_catalogue_idx
  ON comic_series (published_at DESC) WHERE status = 'published';
CREATE INDEX IF NOT EXISTS comic_issues_public_catalogue_idx
  ON comic_issues (series_id, issue_number) WHERE status = 'published';
CREATE INDEX IF NOT EXISTS comic_pages_issue_order_idx
  ON comic_pages (issue_id, page_number);
CREATE INDEX IF NOT EXISTS comic_progress_recent_idx
  ON comic_reading_progress (user_id, last_read_at DESC);
CREATE INDEX IF NOT EXISTS comic_bookmarks_user_idx
  ON comic_bookmarks (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS comic_memberships_user_idx
  ON creator_memberships (user_id, series_id);

COMMIT;
