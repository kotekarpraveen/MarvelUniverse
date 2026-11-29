#!/usr/bin/env node
/**
 * MARVELVERSE — Authorized Movie Artwork Sync Pipeline
 *
 * Syncs verified portrait posters (~2:3) and wide backdrops (~16:9) from TMDB
 * into `src/data/movieArtwork.json` and merges artwork-only fields into
 * `src/data/movies.json` without altering chronology, universe assignments,
 * character relationships, or story descriptions.
 *
 * Usage:
 *   TMDB_READ_ACCESS_TOKEN="<token>" node scripts/sync-movie-artwork.mjs
 *   TMDB_API_KEY="<key>" node scripts/sync-movie-artwork.mjs
 *   node scripts/sync-movie-artwork.mjs --merge-only
 *   node scripts/sync-movie-artwork.mjs --dry-run
 *   node scripts/sync-movie-artwork.mjs --skip-url-check
 *
 * Licence notice:
 *   Use TMDB only if your project's intended use complies with the TMDB API
 *   Terms of Use and attribution requirements. Credentials are read exclusively
 *   from environment variables / local `.env` files and are never hardcoded or
 *   exposed in the browser bundle.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

const MOVIES_PATH = path.join(ROOT_DIR, 'src', 'data', 'movies.json');
const MANIFEST_PATH = path.join(ROOT_DIR, 'src', 'data', 'movieArtwork.json');
const MISSING_REPORT_PATH = path.join(ROOT_DIR, 'scripts', 'missing-artwork-report.json');

const TMDB_API_BASE = 'https://api.themoviedb.org/3';
const TMDB_IMAGE_BASE = 'https://image.tmdb.org/t/p';
const TMDB_PATH_REGEX = /^\/[A-Za-z0-9_-]+\.(jpg|jpeg|png|webp)$/i;

const ARGS = new Set(process.argv.slice(2));
const DRY_RUN = ARGS.has('--dry-run');
const MERGE_ONLY = ARGS.has('--merge-only');
const MISSING_ONLY = ARGS.has('--missing-only');
const SKIP_URL_CHECK = ARGS.has('--skip-url-check');

/**
 * Load local .env / .env.local files without requiring external dependencies.
 * Existing process.env values always take precedence.
 */
function loadLocalEnvFiles() {
  for (const filename of ['.env.local', '.env']) {
    const filePath = path.join(ROOT_DIR, filename);
    if (!fs.existsSync(filePath)) continue;
    const raw = fs.readFileSync(filePath, 'utf8');
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eqIdx = trimmed.indexOf('=');
      if (eqIdx <= 0) continue;
      const key = trimmed.slice(0, eqIdx).trim();
      let value = trimmed.slice(eqIdx + 1).trim();
      if (
        (value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))
      ) {
        value = value.slice(1, -1);
      }
      if (!(key in process.env) && value !== '') {
        process.env[key] = value;
      }
    }
  }
}

function normalizeTitle(title) {
  return String(title || '')
    .replace(/\(\d{4}\)/g, '')
    .replace(/\*/g, '')
    .replace(/&/g, ' and ')
    .replace(/\bii\b/gi, '2')
    .replace(/\biii\b/gi, '3')
    .replace(/[^a-z0-9\s]/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

function stripYearParenthetical(title) {
  return String(title || '')
    .replace(/\s*\(\d{4}\)\s*/g, ' ')
    .replace(/\*/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractDirectorSurnames(directorField) {
  return String(directorField || '')
    .split(/&|,|\band\b/i)
    .map((part) => part.trim())
    .filter(Boolean)
    .map((name) => {
      const tokens = name
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-zA-Z\s-]/g, '')
        .trim()
        .split(/\s+/);
      return (tokens[tokens.length - 1] || '').toLowerCase();
    })
    .filter((surname) => surname.length >= 3);
}

function getReleaseYear(dateStr) {
  if (!dateStr || typeof dateStr !== 'string') return null;
  const year = Number(dateStr.slice(0, 4));
  return Number.isFinite(year) ? year : null;
}

function isUpcomingMovie(movie) {
  const ts = Date.parse(movie.releaseDate);
  return !Number.isNaN(ts) && ts > Date.now();
}

function computeTitleSimilarity(expectedTitle, candidateTitle) {
  const a = normalizeTitle(expectedTitle);
  const b = normalizeTitle(candidateTitle);
  if (!a || !b) return 0;
  if (a === b) return 1.0;
  if (b.startsWith(a) || a.startsWith(b)) return 0.9;
  const aTokens = new Set(a.split(' '));
  const bTokens = new Set(b.split(' '));
  let overlap = 0;
  for (const t of aTokens) {
    if (bTokens.has(t)) overlap++;
  }
  const union = new Set([...aTokens, ...bTokens]).size;
  return union > 0 ? overlap / union : 0;
}

async function tmdbFetch(endpoint, params = {}, auth, maxAttempts = 4) {
  const url = new URL(`${TMDB_API_BASE}${endpoint}`);
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== '') {
      url.searchParams.set(k, String(v));
    }
  }
  const headers = { Accept: 'application/json' };
  if (auth.readAccessToken) {
    headers.Authorization = `Bearer ${auth.readAccessToken}`;
  } else if (auth.apiKey) {
    url.searchParams.set('api_key', auth.apiKey);
  }

  let lastError = null;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const res = await fetch(url, { headers, signal: AbortSignal.timeout(10000) });
      if (res.status === 429 || res.status >= 500) {
        lastError = new Error(`TMDB HTTP ${res.status} on ${endpoint}`);
      } else if (!res.ok) {
        throw new Error(`TMDB HTTP ${res.status} on ${endpoint}`);
      } else {
        return res.json();
      }
    } catch (err) {
      lastError = err;
    }
    if (attempt < maxAttempts) {
      await new Promise((r) => setTimeout(r, 400 * attempt));
    }
  }
  throw lastError || new Error(`TMDB request failed on ${endpoint}`);
}

async function verifyRemoteImageUrl(url) {
  if (SKIP_URL_CHECK) return true;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetch(url, { method: 'HEAD', signal: AbortSignal.timeout(8000) });
      if (res.ok) return true;
    } catch {
      // retry transient network resets
    }
    if (attempt < 3) {
      await new Promise((r) => setTimeout(r, 350 * attempt));
    }
  }
  return false;
}

function selectBestPortraitPoster(details) {
  const candidates = Array.isArray(details?.images?.posters) ? details.images.posters : [];
  const portraitCandidates = candidates.filter((p) => {
    if (!p || !TMDB_PATH_REGEX.test(p.file_path || '')) return false;
    const ratio = Number(p.aspect_ratio || 0);
    // Strict portrait poster band around 2:3 (0.667)
    return ratio >= 0.62 && ratio <= 0.72;
  });

  if (portraitCandidates.length > 0) {
    portraitCandidates.sort((a, b) => {
      const aEn = a.iso_639_1 === 'en' ? 1 : 0;
      const bEn = b.iso_639_1 === 'en' ? 1 : 0;
      if (aEn !== bEn) return bEn - aEn;
      const aPrimary = a.file_path === details.poster_path ? 1 : 0;
      const bPrimary = b.file_path === details.poster_path ? 1 : 0;
      if (aPrimary !== bPrimary) return bPrimary - aPrimary;
      return (b.vote_average || 0) * Math.log10((b.vote_count || 0) + 10) -
        (a.vote_average || 0) * Math.log10((a.vote_count || 0) + 10);
    });
    return portraitCandidates[0].file_path;
  }

  if (TMDB_PATH_REGEX.test(details?.poster_path || '')) {
    return details.poster_path;
  }
  return null;
}

function selectBestWideBackdrop(details) {
  const candidates = Array.isArray(details?.images?.backdrops) ? details.images.backdrops : [];
  const wideCandidates = candidates.filter((b) => {
    if (!b || !TMDB_PATH_REGEX.test(b.file_path || '')) return false;
    const ratio = Number(b.aspect_ratio || 0);
    return ratio >= 1.65 && ratio <= 1.9;
  });

  if (wideCandidates.length > 0) {
    wideCandidates.sort((a, b) => {
      const aTextless = a.iso_639_1 === null ? 1 : 0;
      const bTextless = b.iso_639_1 === null ? 1 : 0;
      if (aTextless !== bTextless) return bTextless - aTextless;
      return (b.width || 0) - (a.width || 0);
    });
    return wideCandidates[0].file_path;
  }

  if (TMDB_PATH_REGEX.test(details?.backdrop_path || '')) {
    return details.backdrop_path;
  }
  return null;
}

async function resolveMovieOnTmdb(movie, auth) {
  const cleanQuery = stripYearParenthetical(movie.title);

  // Search first with primary_release_year, then fall back to broad title search for +-1yr regional release shifts
  const primarySearch = await tmdbFetch(
    '/search/movie',
    {
      query: cleanQuery,
      primary_release_year: movie.releaseYear,
      include_adult: 'false',
      language: 'en-US',
    },
    auth,
  );

  let results = Array.isArray(primarySearch?.results) ? primarySearch.results : [];
  if (results.length === 0) {
    const fallbackSearch = await tmdbFetch(
      '/search/movie',
      {
        query: cleanQuery,
        include_adult: 'false',
        language: 'en-US',
      },
      auth,
    );
    results = Array.isArray(fallbackSearch?.results) ? fallbackSearch.results : [];
  }

  if (results.length === 0) {
    return { ok: false, reason: 'No TMDB search candidates returned for title and release year.' };
  }

  // Score top candidates by title similarity + release year proximity
  const ranked = results
    .map((candidate) => {
      const sim = Math.max(
        computeTitleSimilarity(movie.title, candidate.title),
        computeTitleSimilarity(movie.title, candidate.original_title),
      );
      const candYear = getReleaseYear(candidate.release_date);
      const yearDelta = candYear === null ? 99 : Math.abs(candYear - movie.releaseYear);
      const yearScore = yearDelta === 0 ? 1.0 : yearDelta === 1 ? 0.65 : 0;
      return {
        candidate,
        sim,
        yearDelta,
        preliminaryScore: sim * 0.65 + yearScore * 0.35,
      };
    })
    .filter((entry) => entry.yearDelta <= 1 && entry.sim >= 0.45)
    .sort((a, b) => b.preliminaryScore - a.preliminaryScore)
    .slice(0, 4);

  if (ranked.length === 0) {
    return {
      ok: false,
      reason: `No TMDB candidate matched title "${movie.title}" within +/-1 year of ${movie.releaseYear}.`,
    };
  }

  const expectedSurnames = extractDirectorSurnames(movie.director);

  for (const item of ranked) {
    const details = await tmdbFetch(
      `/movie/${item.candidate.id}`,
      {
        append_to_response: 'credits,images',
        include_image_language: 'en,null',
      },
      auth,
    );

    const directors = (details?.credits?.crew || [])
      .filter((c) => c.job === 'Director')
      .map((c) =>
        String(c.name || '')
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .toLowerCase(),
      );

    const directorConfirmed =
      expectedSurnames.length > 0 &&
      expectedSurnames.some((surname) => directors.some((d) => d.includes(surname)));

    // Require either director confirmation OR exact title + exact release year match
    const exactTitleAndYear = item.sim >= 0.95 && item.yearDelta === 0;
    if (!directorConfirmed && !exactTitleAndYear) {
      continue;
    }

    const posterPath = selectBestPortraitPoster(details);
    const backdropPath = selectBestWideBackdrop(details);

    if (!posterPath) {
      return {
        ok: false,
        sourceMovieId: String(details.id),
        backdropPath,
        reason: isUpcomingMovie(movie)
          ? 'Upcoming movie has no officially released portrait poster on TMDB yet.'
          : 'Matched movie on TMDB, but no verified portrait poster (2:3) is available.',
      };
    }

    const posterCheckUrl = `${TMDB_IMAGE_BASE}/w500${posterPath}`;
    const posterReachable = await verifyRemoteImageUrl(posterCheckUrl);
    if (!posterReachable) {
      return {
        ok: false,
        sourceMovieId: String(details.id),
        reason: `TMDB poster URL failed HTTP HEAD verification: ${posterCheckUrl}`,
      };
    }

    return {
      ok: true,
      sourceMovieId: String(details.id),
      posterPath,
      backdropPath,
      directorConfirmed,
    };
  }

  return {
    ok: false,
    reason: `Top TMDB candidates failed director/title confirmation for "${movie.title}" (${movie.releaseYear}, Dir. ${movie.director}).`,
  };
}

function mergeManifestIntoMovies(movies, manifestEntries) {
  const byId = new Map(manifestEntries.map((entry) => [entry.movieId, entry]));

  return movies.map((movie) => {
    const entry = byId.get(movie.id);
    if (!entry) return movie;

    const hasValidPoster =
      entry.licenseStatus === 'authorized-licensed' &&
      typeof entry.posterPath === 'string' &&
      (TMDB_PATH_REGEX.test(entry.posterPath) || entry.posterPath.startsWith('https://'));

    const hasValidBackdrop =
      entry.licenseStatus === 'authorized-licensed' &&
      typeof entry.backdropPath === 'string' &&
      (TMDB_PATH_REGEX.test(entry.backdropPath) || entry.backdropPath.startsWith('https://'));

    const resolvedPosterUrl = hasValidPoster
      ? TMDB_PATH_REGEX.test(entry.posterPath)
        ? `${TMDB_IMAGE_BASE}/w500${entry.posterPath}`
        : entry.posterPath
      : null;

    const resolvedThumbnailUrl = hasValidPoster
      ? TMDB_PATH_REGEX.test(entry.posterPath)
        ? `${TMDB_IMAGE_BASE}/w342${entry.posterPath}`
        : entry.posterPath
      : movie.thumbnailUrl;

    const resolvedBackdropUrl = hasValidBackdrop
      ? TMDB_PATH_REGEX.test(entry.backdropPath)
        ? `${TMDB_IMAGE_BASE}/w1280${entry.backdropPath}`
        : entry.backdropPath
      : movie.backdropUrl;

    // Strictly preserve chronology, universe assignments, characters, and story descriptions.
    return {
      ...movie,
      posterPath: hasValidPoster ? entry.posterPath : null,
      posterUrl: resolvedPosterUrl,
      backdropPath: hasValidBackdrop ? entry.backdropPath : null,
      backdropUrl: resolvedBackdropUrl,
      thumbnailUrl: resolvedThumbnailUrl,
      artworkSource: hasValidPoster
        ? entry.source === 'tmdb'
          ? 'TMDB Authorized Artwork API'
          : entry.source || movie.artworkSource
        : movie.artworkSource,
      artworkSourceMovieId: entry.sourceMovieId ?? null,
      artworkLicenseStatus: hasValidPoster ? entry.licenseStatus : 'awaiting-licensed-key-art',
      imageAlt: hasValidPoster
        ? `${movie.title} (${movie.releaseYear}) theatrical movie poster`
        : movie.imageAlt,
    };
  });
}

function writeMissingReport(movies, manifestEntries, globalBlocker = null) {
  const movieById = new Map(movies.map((m) => [m.id, m]));
  const missing = manifestEntries
    .filter((entry) => !entry.posterPath)
    .map((entry) => {
      const m = movieById.get(entry.movieId);
      return {
        movieId: entry.movieId,
        title: m?.title ?? entry.movieId,
        releaseYear: m?.releaseYear ?? null,
        upcoming: m ? isUpcomingMovie(m) : false,
        sourceMovieId: entry.sourceMovieId ?? null,
        reason: entry.missingReason || globalBlocker || 'No verified portrait poster populated.',
      };
    });

  const report = {
    generatedAt: new Date().toISOString(),
    totalMovies: movies.length,
    populatedPosters: movies.length - missing.length,
    missingPosters: missing.length,
    blocker: globalBlocker,
    missingMovies: missing,
  };

  if (!DRY_RUN) {
    fs.writeFileSync(MISSING_REPORT_PATH, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
  }
  return report;
}

async function main() {
  loadLocalEnvFiles();

  const movies = JSON.parse(fs.readFileSync(MOVIES_PATH, 'utf8'));

  if (MERGE_ONLY) {
    if (!fs.existsSync(MANIFEST_PATH)) {
      console.error(`Manifest not found at ${MANIFEST_PATH}.`);
      process.exit(1);
    }
    const existingManifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));
    const mergedMovies = mergeManifestIntoMovies(movies, existingManifest);
    if (!DRY_RUN) {
      fs.writeFileSync(MOVIES_PATH, `${JSON.stringify(mergedMovies, null, 2)}\n`, 'utf8');
    }
    const report = writeMissingReport(mergedMovies, existingManifest);
    console.log(
      `Merged ${existingManifest.length} manifest entries into src/data/movies.json ` +
        `(${report.populatedPosters} populated, ${report.missingPosters} missing).`,
    );
    return;
  }

  const readAccessToken = (process.env.TMDB_READ_ACCESS_TOKEN || '').trim();
  const apiKey = (process.env.TMDB_API_KEY || '').trim();
  const licenseStatus =
    process.env.ARTWORK_LICENSE_STATUS === 'awaiting-licensed-key-art'
      ? 'awaiting-licensed-key-art'
      : 'authorized-licensed';

  if (!readAccessToken && !apiKey) {
    const blocker =
      'Authorized artwork credentials missing: set TMDB_READ_ACCESS_TOKEN or TMDB_API_KEY in your environment (never hardcoded or VITE_-prefixed) and confirm TMDB API licence compliance before running `npm run sync:artwork`.';

    // Preserve any existing verified manifest entries; initialize missing ones cleanly as null.
    const existingById = new Map();
    if (fs.existsSync(MANIFEST_PATH)) {
      for (const item of JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'))) {
        existingById.set(item.movieId, item);
      }
    }

    const manifest = movies.map((movie) => {
      const existing = existingById.get(movie.id);
      if (existing && existing.posterPath) {
        return existing;
      }
      return {
        movieId: movie.id,
        posterPath: null,
        backdropPath: null,
        source: null,
        sourceMovieId: null,
        licenseStatus: 'awaiting-licensed-key-art',
        missingReason: isUpcomingMovie(movie)
          ? 'Upcoming release without officially released poster.'
          : blocker,
      };
    });

    if (!DRY_RUN) {
      fs.writeFileSync(MANIFEST_PATH, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
    }
    const report = writeMissingReport(movies, manifest, blocker);

    console.warn('\n[sync-movie-artwork] SKIPPED LIVE API FETCH — NO CREDENTIALS CONFIGURED');
    console.warn(`Reason: ${blocker}`);
    console.warn(
      `Manifest written to src/data/movieArtwork.json (${report.populatedPosters}/${report.totalMovies} populated, ${report.missingPosters} missing).`,
    );
    console.warn(`Missing report written to scripts/missing-artwork-report.json.\n`);
    return;
  }

  console.log(
    `[sync-movie-artwork] Syncing ${movies.length} movies via TMDB API ` +
      `(licenseStatus=${licenseStatus}${MISSING_ONLY ? ', mode=missing-only' : ''})...`,
  );

  const existingManifestById = new Map();
  if (MISSING_ONLY && fs.existsSync(MANIFEST_PATH)) {
    for (const item of JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'))) {
      existingManifestById.set(item.movieId, item);
    }
  }

  const auth = { readAccessToken, apiKey };
  const usedSourceIds = new Set();
  const usedPosterPaths = new Set();
  const manifest = [];

  for (const existing of existingManifestById.values()) {
    if (existing?.posterPath && existing?.sourceMovieId) {
      usedSourceIds.add(String(existing.sourceMovieId));
      usedPosterPaths.add(existing.posterPath);
    }
  }

  for (let i = 0; i < movies.length; i++) {
    const movie = movies[i];
    const existing = existingManifestById.get(movie.id);
    if (MISSING_ONLY && existing && existing.posterPath) {
      manifest.push(existing);
      continue;
    }
    try {
      const match = await resolveMovieOnTmdb(movie, auth);
      if (!match.ok) {
        manifest.push({
          movieId: movie.id,
          posterPath: null,
          backdropPath: match.backdropPath ?? null,
          source: match.sourceMovieId ? 'tmdb' : null,
          sourceMovieId: match.sourceMovieId ?? null,
          licenseStatus: 'awaiting-licensed-key-art',
          missingReason: match.reason,
        });
        console.log(`  [${i + 1}/${movies.length}] MISS  ${movie.id} — ${match.reason}`);
      } else if (usedSourceIds.has(match.sourceMovieId)) {
        const reason = `Duplicate TMDB sourceMovieId (${match.sourceMovieId}) rejected to prevent cross-movie collision.`;
        manifest.push({
          movieId: movie.id,
          posterPath: null,
          backdropPath: null,
          source: null,
          sourceMovieId: null,
          licenseStatus: 'awaiting-licensed-key-art',
          missingReason: reason,
        });
        console.warn(`  [${i + 1}/${movies.length}] DUP   ${movie.id} — ${reason}`);
      } else if (usedPosterPaths.has(match.posterPath)) {
        const reason = `Duplicate posterPath (${match.posterPath}) rejected to prevent reusing another film's poster.`;
        manifest.push({
          movieId: movie.id,
          posterPath: null,
          backdropPath: null,
          source: null,
          sourceMovieId: null,
          licenseStatus: 'awaiting-licensed-key-art',
          missingReason: reason,
        });
        console.warn(`  [${i + 1}/${movies.length}] DUP   ${movie.id} — ${reason}`);
      } else {
        usedSourceIds.add(match.sourceMovieId);
        usedPosterPaths.add(match.posterPath);
        manifest.push({
          movieId: movie.id,
          posterPath: match.posterPath,
          backdropPath: match.backdropPath ?? null,
          source: 'tmdb',
          sourceMovieId: match.sourceMovieId,
          licenseStatus,
        });
        console.log(
          `  [${i + 1}/${movies.length}] OK    ${movie.id} -> tmdb:${match.sourceMovieId} (${match.posterPath})`,
        );
      }
    } catch (err) {
      const reason = `TMDB request failed: ${err instanceof Error ? err.message : String(err)}`;
      manifest.push({
        movieId: movie.id,
        posterPath: null,
        backdropPath: null,
        source: null,
        sourceMovieId: null,
        licenseStatus: 'awaiting-licensed-key-art',
        missingReason: reason,
      });
      console.error(`  [${i + 1}/${movies.length}] ERR   ${movie.id} — ${reason}`);
    }

    // Gentle pacing to stay well within TMDB rate limits
    await new Promise((r) => setTimeout(r, 120));
  }

  const mergedMovies = mergeManifestIntoMovies(movies, manifest);

  if (!DRY_RUN) {
    fs.writeFileSync(MANIFEST_PATH, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
    fs.writeFileSync(MOVIES_PATH, `${JSON.stringify(mergedMovies, null, 2)}\n`, 'utf8');
  }

  const report = writeMissingReport(mergedMovies, manifest);
  console.log(
    `\n[sync-movie-artwork] Complete: ${report.populatedPosters}/${report.totalMovies} movies populated, ${report.missingPosters} missing.`,
  );
}

main().catch((err) => {
  console.error('[sync-movie-artwork] Fatal error:', err);
  process.exit(1);
});
