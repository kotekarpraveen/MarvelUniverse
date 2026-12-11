#!/usr/bin/env node
/**
 * MARVELVERSE — Movie Artwork Catalogue Validator
 *
 * Audits `src/data/movies.json` and `src/data/movieArtwork.json` and reports:
 * - Total movie records
 * - Valid poster records
 * - Missing poster records (with exact reasons)
 * - Duplicate poster assignments
 * - Invalid image paths (including generic cosmic backdrops misused as posters)
 * - Movies with mismatched source IDs or manifest desync
 * - Upcoming movies without officially released posters
 * - Optional remote URL HTTP HEAD broken-image checks (`--check-urls`)
 *
 * Usage:
 *   node scripts/validate-movie-artwork.mjs
 *   node scripts/validate-movie-artwork.mjs --check-urls
 *   node scripts/validate-movie-artwork.mjs --strict
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

const MOVIES_PATH = path.join(ROOT_DIR, 'src', 'data', 'movies.json');
const MANIFEST_PATH = path.join(ROOT_DIR, 'src', 'data', 'movieArtwork.json');

const TMDB_IMAGE_BASE = 'https://image.tmdb.org/t/p';
const TMDB_PATH_REGEX = /^\/[A-Za-z0-9_-]+\.(jpg|jpeg|png|webp)$/i;
const GENERIC_BACKDROP_REGEX = /\/src\/assets\/images\/backdrop_/i;

const ARGS = new Set(process.argv.slice(2));
const CHECK_URLS = ARGS.has('--check-urls');
const STRICT = ARGS.has('--strict');

function isValidHttpsUrl(value) {
  if (typeof value !== 'string') return false;
  try {
    const u = new URL(value.trim());
    return u.protocol === 'https:';
  } catch {
    return false;
  }
}

function isValidPosterValue(value) {
  if (typeof value !== 'string' || !value.trim()) return false;
  if (GENERIC_BACKDROP_REGEX.test(value)) return false;
  return TMDB_PATH_REGEX.test(value.trim()) || isValidHttpsUrl(value.trim());
}

function resolveRemotePosterUrl(movie) {
  if (movie.artworkLicenseStatus !== 'authorized-licensed') return null;
  if (typeof movie.posterPath === 'string' && TMDB_PATH_REGEX.test(movie.posterPath.trim())) {
    return `${TMDB_IMAGE_BASE}/w500${movie.posterPath.trim()}`;
  }
  if (isValidHttpsUrl(movie.posterPath)) return movie.posterPath.trim();
  if (typeof movie.posterUrl === 'string' && TMDB_PATH_REGEX.test(movie.posterUrl.trim())) {
    return `${TMDB_IMAGE_BASE}/w500${movie.posterUrl.trim()}`;
  }
  if (isValidHttpsUrl(movie.posterUrl)) return movie.posterUrl.trim();
  return null;
}

function isUpcomingMovie(movie) {
  const ts = Date.parse(movie.releaseDate);
  return !Number.isNaN(ts) && ts > Date.now();
}

function checkLocalAssetExists(assetPath) {
  if (!assetPath || typeof assetPath !== 'string') return false;
  if (assetPath.startsWith('https://')) return true;
  if (assetPath.startsWith('/src/')) {
    return fs.existsSync(path.join(ROOT_DIR, assetPath.slice(1)));
  }
  if (assetPath.startsWith('/')) {
    return (
      fs.existsSync(path.join(ROOT_DIR, 'public', assetPath.slice(1))) ||
      fs.existsSync(path.join(ROOT_DIR, assetPath.slice(1)))
    );
  }
  return false;
}

async function main() {
  const movies = JSON.parse(fs.readFileSync(MOVIES_PATH, 'utf8'));
  const manifestExists = fs.existsSync(MANIFEST_PATH);
  const manifest = manifestExists ? JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8')) : [];

  const movieById = new Map(movies.map((m) => [m.id, m]));
  const manifestById = new Map();
  const duplicateManifestIds = [];
  const orphanManifestIds = [];

  for (const entry of manifest) {
    if (manifestById.has(entry.movieId)) {
      duplicateManifestIds.push(entry.movieId);
    } else {
      manifestById.set(entry.movieId, entry);
    }
    if (!movieById.has(entry.movieId)) {
      orphanManifestIds.push(entry.movieId);
    }
  }

  let validPosters = 0;
  let pendingLicensedPosters = 0;
  let unmarkedMissingPosters = 0;
  const missingPosters = [];
  const upcomingWithoutPosters = [];
  const invalidImagePaths = [];
  const mismatchedSourceIds = [];
  const brokenRemoteUrls = [];

  const posterUsage = new Map();
  const sourceIdUsage = new Map();

  for (const movie of movies) {
    const manifestEntry = manifestById.get(movie.id);
    const upcoming = isUpcomingMovie(movie);

    // Check local backdrop & portrait assets on disk
    const explicitlyPendingArtwork = manifestEntry?.licenseStatus === 'awaiting-licensed-key-art' && Boolean(manifestEntry?.missingReason?.trim());
    if (!checkLocalAssetExists(movie.backdropUrl) && !TMDB_PATH_REGEX.test(movie.backdropUrl || '') && !(explicitlyPendingArtwork && !movie.backdropUrl)) {
      invalidImagePaths.push({
        movieId: movie.id,
        field: 'backdropUrl',
        value: movie.backdropUrl,
        reason: 'Backdrop image file missing on disk or invalid URL.',
      });
    }

    // Check manifest coverage & source ID alignment
    if (!manifestEntry) {
      mismatchedSourceIds.push({
        movieId: movie.id,
        reason: 'Movie record missing from src/data/movieArtwork.json manifest.',
      });
    } else {
      const movieSourceId = movie.artworkSourceMovieId ?? null;
      const manifestSourceId = manifestEntry.sourceMovieId ?? null;
      if (movieSourceId !== manifestSourceId) {
        mismatchedSourceIds.push({
          movieId: movie.id,
          movieSourceId,
          manifestSourceId,
          reason: 'Movie artworkSourceMovieId does not match movieArtwork.json sourceMovieId.',
        });
      }
      if (manifestSourceId) {
        const key = `${manifestEntry.source || 'unknown'}:${manifestSourceId}`;
        if (!sourceIdUsage.has(key)) sourceIdUsage.set(key, []);
        sourceIdUsage.get(key).push(movie.id);
      }
      if ((movie.posterPath ?? null) !== (manifestEntry.posterPath ?? null)) {
        mismatchedSourceIds.push({
          movieId: movie.id,
          reason: 'Movie posterPath is out of sync with src/data/movieArtwork.json.',
        });
      }
    }

    // Validate poster fields
    const effectivePosterPath = movie.posterPath ?? manifestEntry?.posterPath ?? null;
    const effectivePosterUrl = movie.posterUrl ?? null;

    if (effectivePosterPath !== null && !isValidPosterValue(effectivePosterPath)) {
      invalidImagePaths.push({
        movieId: movie.id,
        field: 'posterPath',
        value: effectivePosterPath,
        reason: GENERIC_BACKDROP_REGEX.test(String(effectivePosterPath))
          ? 'Generic realm/cosmic backdrop must not be assigned as posterPath.'
          : 'Invalid posterPath format (expected TMDB relative path `/...jpg` or HTTPS URL).',
      });
    }
    if (effectivePosterUrl !== null && !isValidPosterValue(effectivePosterUrl)) {
      invalidImagePaths.push({
        movieId: movie.id,
        field: 'posterUrl',
        value: effectivePosterUrl,
        reason: GENERIC_BACKDROP_REGEX.test(String(effectivePosterUrl))
          ? 'Generic realm/cosmic backdrop must not be assigned as posterUrl.'
          : 'Invalid posterUrl format (expected HTTPS URL or TMDB relative path).',
      });
    }

    const remotePosterUrl = resolveRemotePosterUrl({
      posterPath: effectivePosterPath,
      posterUrl: effectivePosterUrl,
      artworkLicenseStatus: manifestEntry?.licenseStatus ?? movie.artworkLicenseStatus,
    });

    if (remotePosterUrl) {
      validPosters++;
      const dedupeKey = effectivePosterPath || remotePosterUrl;
      if (!posterUsage.has(dedupeKey)) posterUsage.set(dedupeKey, []);
      posterUsage.get(dedupeKey).push(movie.id);

      if (CHECK_URLS) {
        try {
          const res = await fetch(remotePosterUrl, { method: 'HEAD' });
          if (!res.ok) {
            brokenRemoteUrls.push({
              movieId: movie.id,
              url: remotePosterUrl,
              status: res.status,
            });
          }
        } catch (err) {
          brokenRemoteUrls.push({
            movieId: movie.id,
            url: remotePosterUrl,
            error: err instanceof Error ? err.message : String(err),
          });
        }
      }
    } else {
      const reason =
        manifestEntry?.missingReason ||
        (upcoming
          ? 'Upcoming movie without officially released poster.'
          : 'No verified licensed poster path populated.');
      if (explicitlyPendingArtwork) pendingLicensedPosters += 1;
      else unmarkedMissingPosters += 1;
      missingPosters.push({
        movieId: movie.id,
        title: movie.title,
        releaseYear: movie.releaseYear,
        reason,
      });
      if (upcoming) {
        upcomingWithoutPosters.push({
          movieId: movie.id,
          title: movie.title,
          releaseDate: movie.releaseDate,
        });
      }
    }
  }

  const duplicatePosterAssignments = [];
  for (const [posterKey, movieIds] of posterUsage.entries()) {
    if (movieIds.length > 1) {
      duplicatePosterAssignments.push({ posterKey, movieIds });
    }
  }

  for (const [sourceKey, movieIds] of sourceIdUsage.entries()) {
    if (movieIds.length > 1) {
      mismatchedSourceIds.push({
        sourceKey,
        movieIds,
        reason: 'Same sourceMovieId assigned to multiple distinct movies.',
      });
    }
  }

  const report = {
    totalMovieRecords: movies.length,
    manifestPresent: manifestExists,
    manifestRecordCount: manifest.length,
    validPosterRecords: validPosters,
    pendingLicensedPosterRecords: pendingLicensedPosters,
    unmarkedMissingPosterRecords: unmarkedMissingPosters,
    missingPosterRecords: missingPosters.length,
    duplicatePosterAssignmentsCount: duplicatePosterAssignments.length,
    duplicatePosterAssignments,
    invalidImagePathsCount: invalidImagePaths.length,
    invalidImagePaths,
    mismatchedSourceIdsCount:
      mismatchedSourceIds.length + duplicateManifestIds.length + orphanManifestIds.length,
    mismatchedSourceIds,
    duplicateManifestIds,
    orphanManifestIds,
    upcomingMoviesWithoutOfficialPostersCount: upcomingWithoutPosters.length,
    upcomingMoviesWithoutOfficialPosters: upcomingWithoutPosters,
    brokenRemoteUrlsChecked: CHECK_URLS,
    brokenRemoteUrlsCount: brokenRemoteUrls.length,
    brokenRemoteUrls,
  };

  console.log(JSON.stringify(report, null, 2));

  const hasStructuralError =
    !manifestExists ||
    duplicatePosterAssignments.length > 0 ||
    invalidImagePaths.length > 0 ||
    report.mismatchedSourceIdsCount > 0 ||
    brokenRemoteUrls.length > 0;

  if (hasStructuralError) {
    console.error('\n[validate-movie-artwork] FAILED: Structural artwork errors detected.');
    process.exit(1);
  }

  if (STRICT && unmarkedMissingPosters > 0) {
    console.error(
      `\n[validate-movie-artwork] STRICT CHECK FAILED: ${unmarkedMissingPosters} movies are missing both verified posters and an explicit pending-artwork reason.`,
    );
    process.exit(1);
  }

  if (missingPosters.length > 0) {
    console.warn(
      `\n[validate-movie-artwork] Structural integrity PASSED: ${validPosters}/${movies.length} verified posters; ${pendingLicensedPosters} explicitly pending licensed artwork; ${unmarkedMissingPosters} unmarked missing posters.`,
    );
  } else {
    console.log(
      `\n[validate-movie-artwork] ALL CHECKS PASSED: ${validPosters}/${movies.length} movies have verified unique posters.`,
    );
  }
}

main().catch((err) => {
  console.error('[validate-movie-artwork] Fatal error:', err);
  process.exit(1);
});
