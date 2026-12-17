-- MARVELVERSE Comics: private artwork bucket and ownership-scoped Storage policies.
-- Apply after 0001, 0002, and 0003.
-- The bucket remains private. Published assets may be read through the Storage API;
-- creator uploads are limited to pre-registered private comic_assets rows.

BEGIN;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'comics-artwork',
  'comics-artwork',
  false,
  52428800,
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/avif']
)
ON CONFLICT (id) DO UPDATE
SET
  name = EXCLUDED.name,
  public = false,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS comics_artwork_read_published_or_owned ON storage.objects;
CREATE POLICY comics_artwork_read_published_or_owned
ON storage.objects
FOR SELECT
TO anon, authenticated
USING (
  bucket_id = 'comics-artwork'
  AND EXISTS (
    SELECT 1
    FROM public.comic_assets asset
    WHERE asset.bucket_name = 'comics-artwork'
      AND asset.object_key = storage.objects.name
      AND (
        asset.owner_user_id = (SELECT auth.uid())
        OR (
          asset.visibility = 'published'
          AND (
            EXISTS (
              SELECT 1 FROM public.comic_series s
              WHERE s.cover_asset_id = asset.id AND s.status = 'published'
            )
            OR EXISTS (
              SELECT 1 FROM public.comic_issues i
              JOIN public.comic_series s ON s.id = i.series_id
              WHERE i.cover_asset_id = asset.id AND i.status = 'published' AND s.status = 'published'
            )
            OR EXISTS (
              SELECT 1 FROM public.comic_pages p
              JOIN public.comic_issues i ON i.id = p.issue_id
              JOIN public.comic_series s ON s.id = i.series_id
              WHERE p.asset_id = asset.id AND i.status = 'published' AND s.status = 'published'
            )
          )
        )
      )
  )
);

DROP POLICY IF EXISTS comics_artwork_insert_owned_private ON storage.objects;
CREATE POLICY comics_artwork_insert_owned_private
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'comics-artwork'
  AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
  AND EXISTS (
    SELECT 1
    FROM public.comic_assets asset
    WHERE asset.owner_user_id = (SELECT auth.uid())
      AND asset.bucket_name = 'comics-artwork'
      AND asset.object_key = storage.objects.name
      AND asset.visibility = 'private'
      AND asset.processing_status = 'pending'
  )
);

DROP POLICY IF EXISTS comics_artwork_delete_owned_private ON storage.objects;
CREATE POLICY comics_artwork_delete_owned_private
ON storage.objects
FOR DELETE
TO authenticated
USING (
  bucket_id = 'comics-artwork'
  AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
  AND EXISTS (
    SELECT 1
    FROM public.comic_assets asset
    WHERE asset.owner_user_id = (SELECT auth.uid())
      AND asset.bucket_name = 'comics-artwork'
      AND asset.object_key = storage.objects.name
      AND asset.visibility = 'private'
  )
);

-- No UPDATE policy: browser clients cannot overwrite or move stored artwork.
-- Uploads must use upsert=false and a new, unique object key.

COMMIT;
