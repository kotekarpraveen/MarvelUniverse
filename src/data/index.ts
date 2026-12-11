import universesRaw from './universes.json';
import charactersRaw from './characters.json';
import characterArtworkRaw from './characterArtwork.json';
import moviesRaw from './movies.json';
import movieArtworkRaw from './movieArtwork.json';
import seriesRaw from './series.json';
import sagasRaw from './sagas.json';
import timelinesRaw from './timelines.json';
import connectionsRaw from './connections.json';
import {
  buildTmdbBackdropUrl,
  buildTmdbPosterUrl,
  isValidHttpsUrl,
  isValidTmdbImagePath,
  resolveMoviePosterSrc,
} from './visualAssetRegistry';
import type {
  Character,
  CharacterArtworkManifestEntry,
  ConnectionLink,
  ContinuityCategory,
  InfinityChapterId,
  InfinityStoneId,
  Movie,
  MovieArtworkManifestEntry,
  MovieSourceReference,
  Saga,
  SeriesItem,
  TimelineEventItem,
  Universe,
} from '../types/multiverse';
import { INFINITY_STONES } from './infinityStones';

export const MOVIE_ARTWORK_MANIFEST: MovieArtworkManifestEntry[] =
  movieArtworkRaw as MovieArtworkManifestEntry[];

export const MOVIE_ARTWORK_BY_ID: Record<string, MovieArtworkManifestEntry> =
  Object.fromEntries(MOVIE_ARTWORK_MANIFEST.map((entry) => [entry.movieId, entry]));

function mergeMovieWithArtworkManifest(movie: Movie): Movie {
  const entry = MOVIE_ARTWORK_BY_ID[movie.id];
  if (!entry) return movie;

  const isLicensed = entry.licenseStatus === 'authorized-licensed';
  const rawPosterPath = entry.posterPath?.trim() || null;
  const rawBackdropPath = entry.backdropPath?.trim() || null;

  const validPosterPath =
    isLicensed && rawPosterPath && (isValidTmdbImagePath(rawPosterPath) || isValidHttpsUrl(rawPosterPath))
      ? rawPosterPath
      : null;
  const validBackdropPath =
    isLicensed && rawBackdropPath && (isValidTmdbImagePath(rawBackdropPath) || isValidHttpsUrl(rawBackdropPath))
      ? rawBackdropPath
      : null;

  if (!validPosterPath && !validBackdropPath) {
    return {
      ...movie,
      artworkSourceMovieId: entry.sourceMovieId ?? movie.artworkSourceMovieId ?? null,
    };
  }

  const resolvedPosterUrl = validPosterPath
    ? isValidTmdbImagePath(validPosterPath)
      ? buildTmdbPosterUrl(validPosterPath, 'w500')
      : validPosterPath
    : movie.posterUrl;

  const resolvedThumbnailUrl = validPosterPath
    ? isValidTmdbImagePath(validPosterPath)
      ? buildTmdbPosterUrl(validPosterPath, 'w342')
      : validPosterPath
    : movie.thumbnailUrl;

  const resolvedBackdropUrl = validBackdropPath
    ? isValidTmdbImagePath(validBackdropPath)
      ? buildTmdbBackdropUrl(validBackdropPath, 'w1280')
      : validBackdropPath
    : movie.backdropUrl;

  return {
    ...movie,
    posterPath: validPosterPath ?? movie.posterPath,
    posterUrl: resolvedPosterUrl,
    backdropPath: validBackdropPath ?? movie.backdropPath ?? null,
    backdropUrl: resolvedBackdropUrl,
    thumbnailUrl: resolvedThumbnailUrl,
    artworkSource:
      entry.source === 'tmdb'
        ? 'TMDB Authorized Artwork API'
        : entry.source || movie.artworkSource,
    artworkSourceMovieId: entry.sourceMovieId ?? movie.artworkSourceMovieId ?? null,
    artworkLicenseStatus: validPosterPath ? entry.licenseStatus : movie.artworkLicenseStatus,
    imageAlt: validPosterPath
      ? `${movie.title} (${movie.releaseYear}) theatrical movie poster`
      : movie.imageAlt,
  };
}

export const CHARACTER_ARTWORK_MANIFEST: CharacterArtworkManifestEntry[] =
  characterArtworkRaw as CharacterArtworkManifestEntry[];

export const CHARACTER_ARTWORK_BY_ID: Record<string, CharacterArtworkManifestEntry> =
  Object.fromEntries(CHARACTER_ARTWORK_MANIFEST.map((entry) => [entry.characterId, entry]));

function mergeCharacterWithArtworkManifest(character: Character): Character {
  const entry = CHARACTER_ARTWORK_BY_ID[character.id];
  if (!entry) return character;

  const isAuthorizedPortrait =
    entry.licenseStatus === 'authorized-actor-portrait' ||
    entry.licenseStatus === 'authorized-licensed';
  const rawPortraitPath = entry.portraitPath?.trim() || null;
  const validPortraitPath =
    isAuthorizedPortrait &&
    rawPortraitPath &&
    (isValidTmdbImagePath(rawPortraitPath) || isValidHttpsUrl(rawPortraitPath))
      ? rawPortraitPath
      : null;

  if (!validPortraitPath) {
    return {
      ...character,
      artworkSourcePersonId: entry.sourcePersonId ?? character.artworkSourcePersonId ?? null,
    };
  }

  const resolvedPortraitUrl = isValidTmdbImagePath(validPortraitPath)
    ? buildTmdbPosterUrl(validPortraitPath, 'w500')
    : validPortraitPath;

  const actorName = entry.portrayedBy?.trim() || character.portrayedBy || null;

  return {
    ...character,
    portraitPath: validPortraitPath,
    portraitUrl: resolvedPortraitUrl,
    portrayedBy: actorName,
    artworkType:
      entry.licenseStatus === 'authorized-actor-portrait'
        ? 'authorized-actor-portrait'
        : 'licensed',
    artworkSource:
      entry.source === 'tmdb'
        ? 'TMDB Person Profile API'
        : entry.source || character.artworkSource,
    artworkSourcePersonId: entry.sourcePersonId ?? character.artworkSourcePersonId ?? null,
    artworkLicenseStatus: entry.licenseStatus,
    artworkCreditNote:
      entry.licenseStatus === 'authorized-actor-portrait' && actorName
        ? `Actor portrait: ${actorName}${entry.sourcePersonId ? ` (TMDB Person #${entry.sourcePersonId})` : ''} — verified cast likeness for ${character.name}, not official studio character key art.`
        : character.artworkCreditNote,
    imageAlt: actorName
      ? `${actorName} as ${character.name} (${character.alias}) — verified TMDB actor portrait`
      : `${character.name} (${character.alias}) verified portrait`,
  };
}

export const UNIVERSES: Universe[] = universesRaw as Universe[];
export const CHARACTERS: Character[] = (charactersRaw as Character[]).map(
  mergeCharacterWithArtworkManifest,
);
export const MOVIES: Movie[] = (moviesRaw as Movie[]).map(mergeMovieWithArtworkManifest);
export const SERIES: SeriesItem[] = seriesRaw as SeriesItem[];
export const SAGAS: Saga[] = sagasRaw as Saga[];
export const TIMELINE_EVENTS: TimelineEventItem[] = timelinesRaw as TimelineEventItem[];
export const CONNECTIONS: ConnectionLink[] = connectionsRaw as ConnectionLink[];

export const UNIVERSE_BY_ID: Record<string, Universe> = Object.fromEntries(
  UNIVERSES.map((u) => [u.id, u]),
);
export const CHARACTER_BY_ID: Record<string, Character> = Object.fromEntries(
  CHARACTERS.map((c) => [c.id, c]),
);
export const MOVIE_BY_ID: Record<string, Movie> = Object.fromEntries(
  MOVIES.map((m) => [m.id, m]),
);
export const SERIES_BY_ID: Record<string, SeriesItem> = Object.fromEntries(
  SERIES.map((s) => [s.id, s]),
);
export const SAGA_BY_ID: Record<string, Saga> = Object.fromEntries(
  SAGAS.map((s) => [s.id, s]),
);

export const MCU_THEATRICAL_MOVIES: Movie[] = MOVIES.filter(
  (m) => m.continuityCategory === 'Marvel Cinematic Universe',
).sort(
  (a, b) =>
    new Date(a.releaseDate).getTime() - new Date(b.releaseDate).getTime(),
);

export const MCU_THEATRICAL_COUNT = MCU_THEATRICAL_MOVIES.length;
export const TOTAL_THEATRICAL_COUNT = MOVIES.length;
export const TOTAL_CHARACTER_COUNT = CHARACTERS.length;

const mcuYears = MCU_THEATRICAL_MOVIES.map((m) => m.releaseYear).sort((a, b) => a - b);
export const MCU_FIRST_RELEASE_YEAR = mcuYears[0] ?? 2008;
export const MCU_LATEST_RELEASE_YEAR = mcuYears[mcuYears.length - 1] ?? 2026;
export const MCU_RELEASE_YEAR_RANGE = `${MCU_FIRST_RELEASE_YEAR}–${MCU_LATEST_RELEASE_YEAR}`;

export function getMovieSourceTransparency(movie: Movie): MovieSourceReference[] {
  const refs: MovieSourceReference[] = [];
  const tmdbId = movie.artworkSourceMovieId ?? MOVIE_ARTWORK_BY_ID[movie.id]?.sourceMovieId ?? null;
  const manifestEntry = MOVIE_ARTWORK_BY_ID[movie.id];

  // 1. Official Studio Information
  const studioSourceLabel =
    movie.continuityCategory === 'Marvel Cinematic Universe'
      ? 'Marvel Studios / Walt Disney Studios (Sony co-production for Spider-Man titles)'
      : movie.continuityCategory === 'X-Men Film Continuity'
        ? '20th Century Studios (formerly 20th Century Fox)'
        : movie.continuityCategory === 'Spider-Man Film Continuities' ||
            movie.continuityCategory === 'Sony Spider-Man Universe'
          ? 'Sony Pictures / Columbia Pictures'
          : 'Original Theatrical Distributor';

  refs.push({
    id: 'studio-release',
    category: 'official-studio',
    categoryLabel: 'Official Studio Information',
    title: 'Theatrical Release & Studio Continuity',
    detail: `Released ${movie.releaseDate} · Directed by ${movie.director} · ${movie.continuityCategory} (${movie.phaseLabel})${movie.runtimeMinutes ? ` · ${movie.runtimeMinutes} min theatrical runtime` : ''}. Distributor: ${studioSourceLabel}.`,
    url:
      movie.trailerVerificationStatus === 'verified-official' && movie.officialTrailerUrl
        ? movie.officialTrailerUrl
        : undefined,
    urlLabel:
      movie.trailerVerificationStatus === 'verified-official' && movie.officialTrailerUrl
        ? `Official Trailer (${movie.trailerChannelName ?? 'Studio Channel'})`
        : undefined,
  });

  // 2. Verified Third-Party Metadata (TMDB)
  if (tmdbId) {
    refs.push({
      id: 'tmdb-metadata',
      category: 'verified-third-party',
      categoryLabel: 'Verified Third-Party Metadata',
      title: `The Movie Database (TMDB #${tmdbId})`,
      detail: `Verified theatrical poster path (${movie.posterPath ?? 'manifest-matched'}) and core release metadata cross-checked against TMDB movie record #${tmdbId}.`,
      url: `https://www.themoviedb.org/movie/${tmdbId}`,
      urlLabel: `View TMDB #${tmdbId}`,
    });
  }

  // 3. Fan-Curated Chronology / Timeline Placement
  refs.push({
    id: 'chronology-curation',
    category:
      movie.chronologyConfidence === 'confirmed'
        ? 'official-studio'
        : 'fan-curated-chronology',
    categoryLabel:
      movie.chronologyConfidence === 'confirmed'
        ? 'Official Studio Information'
        : 'Fan-Curated Chronology',
    title: `In-Universe Placement (${movie.chronologyConfidence})`,
    detail: `${movie.chronologyEra}. ${movie.chronologyNote}`,
  });

  // 4. Concept Artwork Disclosure (when backdrop or poster uses MARVELVERSE concept art)
  const hasTmdbBackdrop = Boolean(manifestEntry?.backdropPath || movie.backdropPath);
  if (!hasTmdbBackdrop) {
    refs.push({
      id: 'concept-backdrop',
      category: 'concept-artwork',
      categoryLabel: 'Concept Artwork',
      title: 'Widescreen Hero Backdrop',
      detail:
        'The 16:9 atmospheric backdrop behind this detail header is original MARVELVERSE environmental concept art; the 2:3 theatrical movie poster is verified TMDB licensed artwork.',
    });
  } else {
    refs.push({
      id: 'verified-backdrop',
      category: 'verified-third-party',
      categoryLabel: 'Verified Third-Party Metadata',
      title: 'Widescreen Hero Backdrop',
      detail: `Sourced from verified TMDB widescreen backdrop path (${manifestEntry?.backdropPath ?? movie.backdropPath}) for TMDB #${tmdbId ?? 'record'}.`,
    });
  }

  // 5. Unverified Information Disclosure
  const unverifiedNotes: string[] = [];
  if (movie.runtimeMinutes === null) {
    unverifiedNotes.push('Theatrical runtime is not yet verified and is intentionally omitted.');
  }
  if (movie.trailerVerificationStatus !== 'verified-official' || !movie.officialTrailerUrl) {
    unverifiedNotes.push(
      'Official studio YouTube trailer URL has not yet been independently verified; no third-party re-uploads or search links are substituted.',
    );
  }
  if (movie.chronologyConfidence === 'disputed') {
    unverifiedNotes.push(
      'Exact timeline placement is disputed across studio continuity resets or multiverse branches.',
    );
  }
  if (unverifiedNotes.length > 0) {
    refs.push({
      id: 'unverified-fields',
      category: 'unverified',
      categoryLabel: 'Unverified Information',
      title: 'Pending or Unverified Details',
      detail: unverifiedNotes.join(' '),
    });
  }

  return refs;
}

export function getUniverseById(id?: string): Universe | undefined {
  return id ? UNIVERSE_BY_ID[id] : undefined;
}

export function getCharacterById(id?: string): Character | undefined {
  return id ? CHARACTER_BY_ID[id] : undefined;
}

export function getMovieById(id?: string): Movie | undefined {
  return id ? MOVIE_BY_ID[id] : undefined;
}

export function getMoviesByReleaseDate(): Movie[] {
  return [...MOVIES].sort(
    (a, b) => new Date(a.releaseDate).getTime() - new Date(b.releaseDate).getTime(),
  );
}

export function getMoviesByChronology(): Movie[] {
  return [...MOVIES].sort((a, b) => a.chronologyOrder - b.chronologyOrder);
}

export function getMovieReleasePosition(movieId: string): number {
  const sorted = getMoviesByReleaseDate();
  const idx = sorted.findIndex((m) => m.id === movieId);
  return idx >= 0 ? idx + 1 : 0;
}

export function getMovieChronologyPosition(movieId: string): {
  position: number;
  totalInContinuity: number;
} {
  const movie = MOVIE_BY_ID[movieId];
  if (!movie) return { position: 0, totalInContinuity: 0 };
  const sameContinuity = MOVIES.filter(
    (m) => m.continuityCategory === movie.continuityCategory,
  ).sort((a, b) => a.chronologyOrder - b.chronologyOrder);
  const idx = sameContinuity.findIndex((m) => m.id === movieId);
  return {
    position: idx >= 0 ? idx + 1 : 0,
    totalInContinuity: sameContinuity.length,
  };
}

export type McuChronologyEntry =
  | {
      kind: 'movie';
      id: string;
      chronologyOrder: number;
      phaseLabel: string;
      chronologyEra: string;
      chronologyConfidence: 'confirmed' | 'approximate' | 'disputed';
      chronologyNote: string;
      movie: Movie;
    }
  | {
      kind: 'series';
      id: string;
      chronologyOrder: number;
      phaseLabel: string;
      chronologyEra: string;
      chronologyConfidence: 'confirmed' | 'approximate' | 'disputed';
      chronologyNote: string;
      series: SeriesItem;
    };

export function getMcuChronologyEntries(includeSeries: boolean): McuChronologyEntry[] {
  const mcuMovies: McuChronologyEntry[] = MOVIES.filter(
    (m) => m.continuityCategory === 'Marvel Cinematic Universe',
  ).map((m) => ({
    kind: 'movie',
    id: m.id,
    chronologyOrder: m.chronologyOrder,
    phaseLabel: m.phaseLabel,
    chronologyEra: m.chronologyEra,
    chronologyConfidence: m.chronologyConfidence,
    chronologyNote: m.chronologyNote,
    movie: m,
  }));

  const mcuSeries: McuChronologyEntry[] = includeSeries
    ? SERIES.filter((s) => s.continuityCategory === 'Marvel Cinematic Universe').map((s) => ({
        kind: 'series',
        id: s.id,
        chronologyOrder: s.chronologyOrder,
        phaseLabel: s.phaseLabel,
        chronologyEra: s.chronologyEra,
        chronologyConfidence: s.chronologyConfidence,
        chronologyNote: s.chronologyNote,
        series: s,
      }))
    : [];

  return [...mcuMovies, ...mcuSeries].sort(
    (a, b) => a.chronologyOrder - b.chronologyOrder,
  );
}

export interface ContentCoverageReport {
  totalMovies: number;
  liveActionMovies: number;
  animatedMovies: number;
  totalCharacters: number;
  totalSeries: number;
  totalUniverses: number;
  totalSagas: number;
  verifiedTrailersCount: number;
  unavailableTrailersCount: number;
  authorizedMoviePostersCount: number;
  conceptMoviePostersCount: number;
  verifiedCharacterPortraitsCount: number;
  conceptCharacterPortraitsCount: number;
  continuityBreakdown: {
    category: ContinuityCategory;
    count: number;
    span: string;
    canonStatus: string;
  }[];
  mcuPhaseBreakdown: {
    phase: string;
    count: number;
  }[];
  unverifiedRuntimeMovies: Movie[];
  approximateChronologyCount: number;
  disputedChronologyMovies: Movie[];
  futurePlannedAdditions: {
    title: string;
    continuity: string;
    expectedWindow: string;
    note: string;
  }[];
}

export function getContentCoverageReport(): ContentCoverageReport {
  const categories: { category: ContinuityCategory; canonStatus: string }[] = [
    { category: 'Marvel Cinematic Universe', canonStatus: 'Primary Marvel Studios Canon (Phases 1–6)' },
    { category: 'X-Men Film Continuity', canonStatus: 'Separate 20th Century Fox Continuity (Earth-10005)' },
    { category: 'Spider-Man Film Continuities', canonStatus: 'Separate Sony Live-Action & Animated Realities' },
    { category: 'Sony Spider-Man Universe', canonStatus: 'Separate Sony Anti-Hero Continuity (Earth-688)' },
    { category: 'Alternate Realities & Crossovers', canonStatus: 'Standalone Fantastic Four Realities (2005/2007, 2015)' },
    { category: 'Other Marvel Film Continuities', canonStatus: 'Blade Trilogy & Independent Marvel Adaptations' },
  ];

  const continuityBreakdown = categories.map(({ category, canonStatus }) => {
    const items = MOVIES.filter((m) => m.continuityCategory === category);
    const years = items.map((m) => m.releaseYear).sort((a, b) => a - b);
    const span =
      years.length > 0
        ? years[0] === years[years.length - 1]
          ? String(years[0])
          : `${years[0]} – ${years[years.length - 1]}`
        : '—';
    return {
      category,
      count: items.length,
      span,
      canonStatus,
    };
  });

  const mcuPhases = [
    'Phase One',
    'Phase Two',
    'Phase Three',
    'Phase Four',
    'Phase Five',
    'Phase Six',
  ];
  const mcuPhaseBreakdown = mcuPhases.map((phase) => ({
    phase,
    count: MOVIES.filter(
      (m) =>
        m.continuityCategory === 'Marvel Cinematic Universe' &&
        m.phaseLabel === phase,
    ).length,
  }));

  const verifiedTrailersCount = MOVIES.filter(
    (m) => m.trailerVerificationStatus === 'verified-official' && Boolean(m.officialTrailerUrl),
  ).length;
  const authorizedMoviePostersCount = MOVIES.filter((m) =>
    Boolean(resolveMoviePosterSrc(m)),
  ).length;

  const verifiedCharacterPortraitsCount = CHARACTERS.filter(
    (c) =>
      (c.artworkLicenseStatus === 'authorized-actor-portrait' ||
        c.artworkLicenseStatus === 'authorized-licensed') &&
      Boolean(c.portraitPath),
  ).length;

  return {
    totalMovies: MOVIES.length,
    liveActionMovies: MOVIES.filter((m) => m.movieType === 'live-action').length,
    animatedMovies: MOVIES.filter((m) => m.movieType === 'animated').length,
    totalCharacters: CHARACTERS.length,
    totalSeries: SERIES.length,
    totalUniverses: UNIVERSES.length,
    totalSagas: SAGAS.length,
    verifiedTrailersCount,
    unavailableTrailersCount: MOVIES.length - verifiedTrailersCount,
    authorizedMoviePostersCount,
    conceptMoviePostersCount: MOVIES.length - authorizedMoviePostersCount,
    verifiedCharacterPortraitsCount,
    conceptCharacterPortraitsCount: CHARACTERS.length - verifiedCharacterPortraitsCount,
    continuityBreakdown,
    mcuPhaseBreakdown,
    unverifiedRuntimeMovies: MOVIES.filter((m) => m.runtimeMinutes === null),
    approximateChronologyCount: MOVIES.filter(
      (m) => m.chronologyConfidence === 'approximate',
    ).length,
    disputedChronologyMovies: MOVIES.filter(
      (m) => m.chronologyConfidence === 'disputed',
    ),
    futurePlannedAdditions: [
      {
        title: 'Avengers: Doomsday',
        continuity: 'Marvel Cinematic Universe (Phase Six)',
        expectedWindow: 'Dec 18, 2026',
        note: 'Upcoming Multiverse Saga convergence event; kept separate from released catalog until theatrical release and runtime verification.',
      },
      {
        title: 'Avengers: Secret Wars',
        continuity: 'Marvel Cinematic Universe (Phase Six)',
        expectedWindow: '2027',
        note: 'Planned Multiverse Saga climax bridging MCU and legacy film continuities; unreleased.',
      },
      {
        title: 'Spider-Man: Beyond the Spider-Verse',
        continuity: 'Animated Spider-Verse Continuity',
        expectedWindow: '2027',
        note: 'Concluding animated trilogy chapter; held out of verified theatrical catalog until release.',
      },
      {
        title: 'Legacy Pre-1998 Adaptations (Howard the Duck, Punisher 1989)',
        continuity: 'Historical Independent Adaptations',
        expectedWindow: 'Archival Expansion',
        note: 'Queued for future archival catalog expansion outside modern theatrical canon.',
      },
    ],
  };
}

export function getCharacterConnections(characterId: string): {
  target: Character;
  relationship: string;
  description: string;
}[] {
  const results: { target: Character; relationship: string; description: string }[] = [];
  for (const link of CONNECTIONS) {
    if (link.sourceType === 'character' && link.targetType === 'character') {
      if (link.sourceId === characterId && CHARACTER_BY_ID[link.targetId]) {
        results.push({
          target: CHARACTER_BY_ID[link.targetId],
          relationship: link.relationship,
          description: link.description,
        });
      } else if (link.targetId === characterId && CHARACTER_BY_ID[link.sourceId]) {
        results.push({
          target: CHARACTER_BY_ID[link.sourceId],
          relationship: link.relationship,
          description: link.description,
        });
      }
    }
  }
  return results;
}

export type SearchCategory =
  | 'all'
  | 'stones'
  | 'characters'
  | 'movies'
  | 'series'
  | 'universes'
  | 'sagas'
  | 'events';

export interface SearchResultItem {
  id: string;
  category: Exclude<SearchCategory, 'all'>;
  title: string;
  subtitle: string;
  meta: string;
  routeName:
    | 'character-detail'
    | 'movie-detail'
    | 'series'
    | 'universe-detail'
    | 'timelines'
    | 'infinity-stones';
  targetId?: string;
  stoneId?: InfinityStoneId;
  infinityChapter?: InfinityChapterId;
  accentHex?: string;
  timelineMode?: 'saga' | 'chronology';
  score: number;
}

export const SEARCH_SUGGESTIONS = [
  'Infinity Stones',
  'Tesseract',
  'Vormir',
  'Phase One',
  'Doctor Strange',
  'Thanos',
  'Spider-Man',
  'Wolverine',
  'Earth-688',
];

export function searchMultiverse(
  rawQuery: string,
  category: SearchCategory = 'all',
): SearchResultItem[] {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return [];

  const results: SearchResultItem[] = [];

  const matchScore = (primary: string, secondary: string): number => {
    const p = primary.toLowerCase();
    const s = secondary.toLowerCase();
    if (p === q) return 100;
    if (p.startsWith(q)) return 85;
    if (p.includes(q)) return 70;
    if (s.includes(q)) return 45;
    return 0;
  };

  if (category === 'all' || category === 'stones') {
    const hubScore = matchScore(
      'Infinity Stones & Infinity Gauntlet',
      'six singularities thanos quest time heist cosmic origins endgame gauntlet',
    );
    if (hubScore > 0) {
      results.push({
        id: 'stone-hub',
        category: 'stones',
        title: 'Infinity Stones: Cosmic Origins & Thanos Quest',
        subtitle: 'Six Singularities · Interactive 3D Experience',
        meta: 'Earth-199999 · 6 Stones & Infinity Gauntlet',
        routeName: 'infinity-stones',
        infinityChapter: q.includes('gauntlet') ? 'gauntlet' : q.includes('quest') ? 'quest' : 'explorer',
        accentHex: '#E5B95C',
        score: hubScore,
      });
    }

    for (const stone of INFINITY_STONES) {
      const score = matchScore(
        `${stone.name} ${stone.container} ${stone.secondaryVessel ?? ''}`,
        `${stone.aspect} ${stone.colorName} ${stone.primaryLocation} ${stone.powerSummary} ${stone.history} infinity stones`,
      );
      if (score > 0) {
        results.push({
          id: `stone-${stone.id}`,
          category: 'stones',
          title: stone.name,
          subtitle: `${stone.colorName} · ${stone.container}`,
          meta: `${stone.aspect} · ${stone.movieConnections.length} MCU films`,
          routeName: 'infinity-stones',
          stoneId: stone.id,
          infinityChapter: 'explorer',
          accentHex: stone.hex,
          score,
        });
      }
    }
  }

  if (category === 'all' || category === 'characters') {
    for (const c of CHARACTERS) {
      const score = matchScore(
        `${c.name} ${c.alias} ${c.portrayedBy ?? ''}`,
        `${c.role} ${c.summary} ${c.continuityCategory} ${c.storyArcs.join(' ')}`,
      );
      if (score > 0) {
        results.push({
          id: `char-${c.id}`,
          category: 'characters',
          title: c.name,
          subtitle: c.alias,
          meta: `${c.continuityCategory} · ${c.connectedMovieIds.length} films`,
          routeName: 'character-detail',
          targetId: c.id,
          score,
        });
      }
    }
  }

  if (category === 'all' || category === 'movies') {
    for (const m of MOVIES) {
      const score = matchScore(
        m.title,
        `${m.director} ${m.releaseYear} ${m.decade} ${m.movieType} ${m.storySummary} ${m.phaseLabel} ${m.continuityCategory}`,
      );
      if (score > 0) {
        results.push({
          id: `mov-${m.id}`,
          category: 'movies',
          title: m.title,
          subtitle: `${m.releaseYear} · Dir. ${m.director}`,
          meta: `${m.continuityCategory} · ${m.runtimeMinutes ? `${m.runtimeMinutes} min` : 'Runtime unverified'}`,
          routeName: 'movie-detail',
          targetId: m.id,
          score,
        });
      }
    }
  }

  if (category === 'all' || category === 'series') {
    for (const s of SERIES) {
      const score = matchScore(
        s.title,
        `${s.releaseYear} ${s.seasons} ${s.storySummary} ${s.continuityCategory} ${s.phaseLabel}`,
      );
      if (score > 0) {
        results.push({
          id: `series-${s.id}`,
          category: 'series',
          title: s.title,
          subtitle: `${s.releaseYear} · ${s.seasons}`,
          meta: s.continuityCategory,
          routeName: 'series',
          targetId: s.id,
          score,
        });
      }
    }
  }

  if (category === 'all' || category === 'universes') {
    for (const u of UNIVERSES) {
      const score = matchScore(
        `${u.name} ${u.designation}`,
        `${u.shortTagline} ${u.description} ${u.continuityCategory}`,
      );
      if (score > 0) {
        results.push({
          id: `univ-${u.id}`,
          category: 'universes',
          title: u.name,
          subtitle: u.designation,
          meta: `${u.movieIds.length} connected films`,
          routeName: 'universe-detail',
          targetId: u.id,
          score,
        });
      }
    }
  }

  if (category === 'all' || category === 'sagas') {
    for (const s of SAGAS) {
      const score = matchScore(
        s.name,
        `${s.span} ${s.description} ${s.keyThemes.join(' ')} ${s.continuityCategory}`,
      );
      if (score > 0) {
        results.push({
          id: `saga-${s.id}`,
          category: 'sagas',
          title: s.name,
          subtitle: s.span,
          meta: s.continuityCategory,
          routeName: 'timelines',
          timelineMode: 'saga',
          score,
        });
      }
    }
  }

  if (category === 'all' || category === 'events') {
    for (const e of TIMELINE_EVENTS) {
      const score = matchScore(e.title, `${e.era} ${e.description}`);
      if (score > 0) {
        results.push({
          id: `evt-${e.id}`,
          category: 'events',
          title: e.title,
          subtitle: e.era,
          meta: `Chronology (${e.confidence})`,
          routeName: 'timelines',
          timelineMode: 'chronology',
          score,
        });
      }
    }
  }

  return results.sort((a, b) => b.score - a.score);
}
