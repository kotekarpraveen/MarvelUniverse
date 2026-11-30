import type {
  ArtworkLicenseStatus,
  EnvironmentArchetype,
  EnvironmentPresetId,
  MovieEnvironmentRealm,
} from '../types/multiverse';

export interface RealmVisualProfile {
  id: MovieEnvironmentRealm;
  label: string;
  backdropUrl: string;
  environmentPreset: EnvironmentPresetId;
  archetype: EnvironmentArchetype;
  defaultPrimaryHex: string;
  defaultAccentHex: string;
  atmosphereNote: string;
}

// Central registry of all verified local 16:9 original environment backdrops
export const REALM_VISUAL_PROFILES: Record<MovieEnvironmentRealm, RealmVisualProfile> = {
  'cosmic-space': {
    id: 'cosmic-space',
    label: 'Cosmic & Deep Space',
    backdropUrl: '/src/assets/images/backdrop_mcu_cosmic_horizon_1795411803787.jpg',
    environmentPreset: 'celestial-cosmos',
    archetype: 'cosmic-gateway',
    defaultPrimaryHex: '#38BDF8',
    defaultAccentHex: '#FBBF24',
    atmosphereNote: 'Deep-space orbital horizon with golden starfield parallax and volumetric god rays.',
  },
  'earth-metropolis': {
    id: 'earth-metropolis',
    label: 'Earth Metropolis',
    backdropUrl: '/src/assets/images/backdrop_earth_avengers_skyline_1795498963574.jpg',
    environmentPreset: 'earth-metropolis',
    archetype: 'earth-skyline',
    defaultPrimaryHex: '#38BDF8',
    defaultAccentHex: '#E2B76E',
    atmosphereNote: 'Blue-hour metropolitan skyline spires with storm-piercing volumetric sun shafts.',
  },
  'mystic-sanctum': {
    id: 'mystic-sanctum',
    label: 'Mystic & Supernatural',
    backdropUrl: '/src/assets/images/backdrop_mystic_sanctum_mirrors_1795498968457.jpg',
    environmentPreset: 'mystic-sanctum',
    archetype: 'mystic-mandala',
    defaultPrimaryHex: '#F59E0B',
    defaultAccentHex: '#A855F7',
    atmosphereNote: 'Folded mirror-dimension archways and rotating golden sacred-geometry mandalas.',
  },
  'wakanda-vibranium': {
    id: 'wakanda-vibranium',
    label: 'Wakanda',
    backdropUrl: '/src/assets/images/backdrop_wakanda_vibranium_citadel_1795498974141.jpg',
    environmentPreset: 'wakanda-vibranium',
    archetype: 'wakanda-citadel',
    defaultPrimaryHex: '#A855F7',
    defaultAccentHex: '#E2B76E',
    atmosphereNote: 'Highland obsidian-and-gold citadel threaded with luminous violet vibranium conduits.',
  },
  'alternate-realities': {
    id: 'alternate-realities',
    label: 'Alternate Realities',
    backdropUrl: '/src/assets/images/backdrop_alternate_realities_prism_1795498962698.jpg',
    environmentPreset: 'violet-multiverse',
    archetype: 'multiverse-nexus',
    defaultPrimaryHex: '#A78BFA',
    defaultAccentHex: '#38BDF8',
    atmosphereNote: 'Prismatic incursion nexus linking divergent timelines across iridescent space.',
  },
  'xmen-sanctuary': {
    id: 'xmen-sanctuary',
    label: 'X-Men Continuity',
    backdropUrl: '/src/assets/images/backdrop_xmen_amber_sanctuary_1795411804462.jpg',
    environmentPreset: 'golden-celestial',
    archetype: 'celestial-realm',
    defaultPrimaryHex: '#E2B76E',
    defaultAccentHex: '#60A5FA',
    atmosphereNote: 'Amber monumental sanctuary amphitheater honoring the Earth-10005 mutant timeline.',
  },
  'fantastic-four-frontier': {
    id: 'fantastic-four-frontier',
    label: 'Fantastic Four Continuity',
    backdropUrl: '/src/assets/images/backdrop_retro_cosmic_frontier_1795411804895.jpg',
    environmentPreset: 'fantastic-four-frontier',
    archetype: 'astral-frontier',
    defaultPrimaryHex: '#38BDF8',
    defaultAccentHex: '#E2E8F0',
    atmosphereNote: 'Retro-futuristic orbital astrolabe rings bathed in cool cerulean cosmic radiance.',
  },
  'spider-man-metropolis': {
    id: 'spider-man-metropolis',
    label: 'Spider-Man Universes',
    backdropUrl: '/src/assets/images/backdrop_spider_metropolis_rift_1795411804578.jpg',
    environmentPreset: 'dramatic-crimson',
    archetype: 'dark-dimension',
    defaultPrimaryHex: '#E11D48',
    defaultAccentHex: '#38BDF8',
    atmosphereNote: 'High-contrast crimson-and-cobalt skyline fractured by kinetic dimensional rifts.',
  },
};

export const GOTHIC_DARK_BACKDROP =
  '/src/assets/images/backdrop_gothic_dark_dimension_1795411803622.jpg';

export interface VerifiedTrailerEntry {
  url: string;
  youtubeId: string;
  channelName: string;
}

// Strictly studio-verified official YouTube watch URLs — zero search-result URLs, zero invented IDs.
// Films not listed here intentionally report trailerVerificationStatus: 'unavailable'.
export const VERIFIED_OFFICIAL_TRAILERS: Record<string, VerifiedTrailerEntry> = {
  'the-avengers-2012': {
    url: 'https://www.youtube.com/watch?v=eOrNdBpGMv8',
    youtubeId: 'eOrNdBpGMv8',
    channelName: 'Marvel Entertainment',
  },
  'captain-america-civil-war-2016': {
    url: 'https://www.youtube.com/watch?v=43NWzay3W4s',
    youtubeId: '43NWzay3W4s',
    channelName: 'Marvel Entertainment',
  },
  'black-panther-2018': {
    url: 'https://www.youtube.com/watch?v=xjDjIWPwcPU',
    youtubeId: 'xjDjIWPwcPU',
    channelName: 'Marvel Entertainment',
  },
  'avengers-infinity-war-2018': {
    url: 'https://www.youtube.com/watch?v=6ZfuNTqbHE8',
    youtubeId: '6ZfuNTqbHE8',
    channelName: 'Marvel Entertainment',
  },
  'avengers-endgame-2019': {
    url: 'https://www.youtube.com/watch?v=TcMBFSGVi1c',
    youtubeId: 'TcMBFSGVi1c',
    channelName: 'Marvel Entertainment',
  },
  'spider-man-no-way-home-2021': {
    url: 'https://www.youtube.com/watch?v=JfVOs4VSpmA',
    youtubeId: 'JfVOs4VSpmA',
    channelName: 'Sony Pictures Entertainment',
  },
  'doctor-strange-multiverse-of-madness-2022': {
    url: 'https://www.youtube.com/watch?v=Wy1OvwA-1Gc',
    youtubeId: 'Wy1OvwA-1Gc',
    channelName: 'Marvel Entertainment',
  },
  'black-panther-wakanda-forever-2022': {
    url: 'https://www.youtube.com/watch?v=_Z3QKkl1WyM',
    youtubeId: '_Z3QKkl1WyM',
    channelName: 'Marvel Entertainment',
  },
  'deadpool-and-wolverine-2024': {
    url: 'https://www.youtube.com/watch?v=gcEgHZJsvsI',
    youtubeId: 'gcEgHZJsvsI',
    channelName: 'Marvel Entertainment',
  },
  'deadpool-2016': {
    url: 'https://www.youtube.com/watch?v=9WLNjqAt8zE',
    youtubeId: '9WLNjqAt8zE',
    channelName: '20th Century Studios',
  },
  'logan-2017': {
    url: 'https://www.youtube.com/watch?v=XaE_9pfybL4',
    youtubeId: 'XaE_9pfybL4',
    channelName: '20th Century Studios',
  },
  'spider-man-into-the-spider-verse-2018': {
    url: 'https://www.youtube.com/watch?v=tg52up16eq0',
    youtubeId: 'tg52up16eq0',
    channelName: 'Sony Pictures Entertainment',
  },
  'shang-chi-2021': {
    url: 'https://www.youtube.com/watch?v=8YjFbMbfXaQ',
    youtubeId: '8YjFbMbfXaQ',
    channelName: 'Marvel Entertainment',
  },
  'spider-man-across-the-spider-verse-2023': {
    url: 'https://www.youtube.com/watch?v=UUqUZ7uumqE',
    youtubeId: 'UUqUZ7uumqE',
    channelName: 'Sony Pictures Animation',
  },
};

export const TMDB_IMAGE_BASE_URL = 'https://image.tmdb.org/t/p';

export type TmdbPosterSize = 'w185' | 'w342' | 'w500' | 'w780' | 'original';
export type TmdbBackdropSize = 'w780' | 'w1280' | 'original';

const TMDB_RELATIVE_PATH_REGEX = /^\/[A-Za-z0-9_-]+\.(jpg|jpeg|png|webp)$/i;

export function isValidTmdbImagePath(value: string | null | undefined): boolean {
  return typeof value === 'string' && TMDB_RELATIVE_PATH_REGEX.test(value.trim());
}

export function isValidHttpsUrl(value: string | null | undefined): boolean {
  if (typeof value !== 'string') return false;
  try {
    const parsed = new URL(value.trim());
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function buildTmdbPosterUrl(
  posterPath: string,
  size: TmdbPosterSize = 'w500',
): string {
  return `${TMDB_IMAGE_BASE_URL}/${size}${posterPath.trim()}`;
}

export function buildTmdbPosterSrcSet(posterPath: string): string {
  const clean = posterPath.trim();
  return [
    `${TMDB_IMAGE_BASE_URL}/w185${clean} 185w`,
    `${TMDB_IMAGE_BASE_URL}/w342${clean} 342w`,
    `${TMDB_IMAGE_BASE_URL}/w500${clean} 500w`,
    `${TMDB_IMAGE_BASE_URL}/w780${clean} 780w`,
  ].join(', ');
}

export function buildTmdbBackdropUrl(
  backdropPath: string,
  size: TmdbBackdropSize = 'w1280',
): string {
  return `${TMDB_IMAGE_BASE_URL}/${size}${backdropPath.trim()}`;
}

export function buildTmdbProxyImageUrl(
  imagePath: string,
  size: TmdbPosterSize | TmdbBackdropSize = 'w500',
): string {
  const safeSize = size === 'original' ? 'w780' : size;
  let clean = imagePath.trim();
  if (clean.startsWith('%2F') || clean.startsWith('%2f')) {
    try {
      clean = decodeURIComponent(clean).trim();
    } catch {
      // keep clean as-is; regex guards downstream
    }
  }
  return `/api/tmdb-image?size=${encodeURIComponent(safeSize)}&path=${encodeURIComponent(clean)}`;
}

export function buildTmdbProxyPosterSrcSet(posterPath: string): string {
  const clean = posterPath.trim();
  return [
    `${buildTmdbProxyImageUrl(clean, 'w185')} 185w`,
    `${buildTmdbProxyImageUrl(clean, 'w342')} 342w`,
    `${buildTmdbProxyImageUrl(clean, 'w500')} 500w`,
    `${buildTmdbProxyImageUrl(clean, 'w780')} 780w`,
  ].join(', ');
}

const TMDB_FULL_URL_REGEX =
  /^https:\/\/image\.tmdb\.org\/t\/p\/(w185|w342|w500|w780|w1280|original)(\/[A-Za-z0-9_-]+\.(?:jpg|jpeg|png|webp))$/i;

export function toTmdbProxyUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (trimmed.startsWith('/api/tmdb-image?')) return trimmed;
  const match = trimmed.match(TMDB_FULL_URL_REGEX);
  if (!match) return null;
  const [, size, imagePath] = match;
  const safeSize = size === 'original' ? 'w780' : size;
  return `/api/tmdb-image?size=${encodeURIComponent(safeSize)}&path=${encodeURIComponent(imagePath)}`;
}

export function toDirectTmdbUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (TMDB_FULL_URL_REGEX.test(trimmed)) return trimmed;
  if (!trimmed.startsWith('/api/tmdb-image?')) return null;
  try {
    const parsed = new URL(trimmed, 'https://marvelverse.local');
    const size = (parsed.searchParams.get('size') || 'w500').trim();
    const imagePath = (parsed.searchParams.get('path') || '').trim();
    if (!isValidTmdbImagePath(imagePath)) return null;
    if (!['w185', 'w342', 'w500', 'w780', 'w1280'].includes(size)) return null;
    return `${TMDB_IMAGE_BASE_URL}/${size}${imagePath}`;
  } catch {
    return null;
  }
}

const POSTER_FRAME_SIZE_TO_TMDB: Record<'xs' | 'sm' | 'md' | 'lg', TmdbPosterSize> = {
  xs: 'w185',
  sm: 'w342',
  md: 'w500',
  lg: 'w780',
};

export interface ResolvedPosterSources {
  primarySrc: string | null;
  primarySrcSet?: string;
  fallbackSrc: string | null;
  fallbackSrcSet?: string;
}

export function resolveMoviePosterSources(
  movie: {
    posterUrl?: string | null;
    posterPath?: string | null;
    artworkLicenseStatus: ArtworkLicenseStatus;
  },
  frameSize: 'xs' | 'sm' | 'md' | 'lg' = 'md',
): ResolvedPosterSources {
  if (movie.artworkLicenseStatus !== 'authorized-licensed') {
    return { primarySrc: null, fallbackSrc: null };
  }

  const tmdbSize = POSTER_FRAME_SIZE_TO_TMDB[frameSize];
  const posterPath = movie.posterPath?.trim() || null;
  const posterUrl = movie.posterUrl?.trim() || null;

  if (posterPath && isValidTmdbImagePath(posterPath)) {
    return {
      primarySrc: buildTmdbProxyImageUrl(posterPath, tmdbSize),
      primarySrcSet: buildTmdbProxyPosterSrcSet(posterPath),
      fallbackSrc: buildTmdbPosterUrl(posterPath, tmdbSize),
      fallbackSrcSet: buildTmdbPosterSrcSet(posterPath),
    };
  }

  if (posterUrl && isValidTmdbImagePath(posterUrl)) {
    return {
      primarySrc: buildTmdbProxyImageUrl(posterUrl, tmdbSize),
      primarySrcSet: buildTmdbProxyPosterSrcSet(posterUrl),
      fallbackSrc: buildTmdbPosterUrl(posterUrl, tmdbSize),
      fallbackSrcSet: buildTmdbPosterSrcSet(posterUrl),
    };
  }

  const externalCandidate =
    (posterPath && isValidHttpsUrl(posterPath) ? posterPath : null) ||
    (posterUrl && isValidHttpsUrl(posterUrl) ? posterUrl : null);

  if (externalCandidate) {
    const proxied = toTmdbProxyUrl(externalCandidate);
    if (proxied) {
      return {
        primarySrc: proxied,
        fallbackSrc: externalCandidate,
      };
    }
    return {
      primarySrc: externalCandidate,
      fallbackSrc: null,
    };
  }

  return { primarySrc: null, fallbackSrc: null };
}

export function resolveMoviePosterSrc(
  movie: {
    posterUrl?: string | null;
    posterPath?: string | null;
    artworkLicenseStatus: ArtworkLicenseStatus;
  },
  frameSize: 'xs' | 'sm' | 'md' | 'lg' = 'md',
): string | null {
  return resolveMoviePosterSources(movie, frameSize).primarySrc;
}

export function resolveMoviePosterSrcSet(movie: {
  posterPath?: string | null;
  artworkLicenseStatus: ArtworkLicenseStatus;
}): string | undefined {
  if (movie.artworkLicenseStatus !== 'authorized-licensed') return undefined;
  const posterPath = movie.posterPath?.trim() || null;
  if (posterPath && isValidTmdbImagePath(posterPath)) {
    return buildTmdbProxyPosterSrcSet(posterPath);
  }
  return undefined;
}

export function resolveMovieBackdropSrc(
  movie: {
    backdropPath?: string | null;
    backdropUrl: string;
    artworkLicenseStatus: ArtworkLicenseStatus;
  },
  size: TmdbBackdropSize = 'w1280',
): string {
  if (movie.artworkLicenseStatus === 'authorized-licensed') {
    const backdropPath = movie.backdropPath?.trim() || null;
    if (backdropPath && isValidTmdbImagePath(backdropPath)) {
      return buildTmdbProxyImageUrl(backdropPath, size);
    }
    if (backdropPath && isValidHttpsUrl(backdropPath)) {
      return toTmdbProxyUrl(backdropPath) ?? backdropPath;
    }
  }
  return toTmdbProxyUrl(movie.backdropUrl) ?? movie.backdropUrl;
}

export function extractYouTubeVideoId(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    if (parsed.hostname.includes('youtube.com') && parsed.pathname === '/watch') {
      const id = parsed.searchParams.get('v');
      return id && /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null;
    }
    if (parsed.hostname === 'youtu.be') {
      const id = parsed.pathname.slice(1);
      return id && /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null;
    }
  } catch {
    return null;
  }
  return null;
}

export function getOfficialYouTubeEmbedUrl(url: string | null | undefined): string | null {
  const id = extractYouTubeVideoId(url);
  if (!id) return null;
  return `https://www.youtube-nocookie.com/embed/${id}?rel=0&modestbranding=1`;
}

export function resolveCharacterPortraitSrc(
  character: {
    portraitPath?: string | null;
    portraitUrl: string;
    artworkLicenseStatus?: ArtworkLicenseStatus;
  },
  size: 'w185' | 'w342' | 'w500' = 'w500',
): string {
  const portraitPath = character.portraitPath?.trim() || null;
  if (portraitPath && isValidTmdbImagePath(portraitPath)) {
    return buildTmdbProxyImageUrl(portraitPath, size);
  }
  if (portraitPath && isValidHttpsUrl(portraitPath)) {
    return toTmdbProxyUrl(portraitPath) ?? portraitPath;
  }
  const proxied = toTmdbProxyUrl(character.portraitUrl);
  if (proxied) {
    // Allow requesting an appropriately sized proxy variant when portraitUrl already points to TMDB
    const parsed = toDirectTmdbUrl(proxied);
    if (parsed) {
      const pathMatch = parsed.match(TMDB_FULL_URL_REGEX);
      if (pathMatch?.[2]) {
        return buildTmdbProxyImageUrl(pathMatch[2], size);
      }
    }
    return proxied;
  }
  return character.portraitUrl;
}

export function getCharacterPortraitCaption(character: {
  portrayedBy?: string | null;
  artworkLicenseStatus: ArtworkLicenseStatus;
}): string {
  if (character.artworkLicenseStatus === 'authorized-actor-portrait') {
    return character.portrayedBy
      ? `Portrayed by ${character.portrayedBy} · TMDB`
      : 'TMDB Actor Portrait';
  }
  if (character.artworkLicenseStatus === 'authorized-licensed') {
    return 'Authorized Character Artwork';
  }
  return 'Concept Artwork';
}

export function getCharacterPortraitAttribution(character: {
  portrayedBy?: string | null;
  artworkLicenseStatus: ArtworkLicenseStatus;
  artworkCreditNote?: string;
}): string {
  if (character.artworkLicenseStatus === 'authorized-actor-portrait') {
    return character.portrayedBy
      ? `Actor portrait: ${character.portrayedBy} via TMDB · Not official studio character key art`
      : 'Verified TMDB actor portrait · Not official studio character key art';
  }
  return getLicenseStatusLabel(character.artworkLicenseStatus);
}

export function getLicenseStatusLabel(status: ArtworkLicenseStatus): string {
  switch (status) {
    case 'authorized-licensed':
      return 'Authorized studio key art';
    case 'authorized-actor-portrait':
      return 'Verified TMDB actor portrait · Not official studio character key art';
    case 'original-editorial-concept':
      return 'Original MARVELVERSE concept artwork · Not official studio photography';
    case 'awaiting-licensed-key-art':
    default:
      return 'Editorial concept poster · Official studio key art pending commercial license';
  }
}

export function getCharacterBackdropForUniverse(
  universeId: string,
  characterId: string,
): string {
  if (characterId === 'black-panther' || characterId === 'shuri') {
    return REALM_VISUAL_PROFILES['wakanda-vibranium'].backdropUrl;
  }
  if (characterId === 'doctor-strange' || characterId === 'scarlet-witch' || characterId === 'loki') {
    return REALM_VISUAL_PROFILES['mystic-sanctum'].backdropUrl;
  }
  if (characterId === 'blade' || characterId === 'daredevil' || characterId === 'venom') {
    return GOTHIC_DARK_BACKDROP;
  }
  if (
    characterId === 'iron-man' ||
    characterId === 'captain-america' ||
    characterId === 'black-widow' ||
    characterId === 'hulk' ||
    characterId === 'nick-fury' ||
    characterId === 'ant-man'
  ) {
    return REALM_VISUAL_PROFILES['earth-metropolis'].backdropUrl;
  }
  if (
    characterId === 'spider-man' ||
    characterId === 'miles-morales'
  ) {
    return REALM_VISUAL_PROFILES['spider-man-metropolis'].backdropUrl;
  }
  if (
    characterId === 'mister-fantastic' ||
    characterId === 'silver-surfer'
  ) {
    return REALM_VISUAL_PROFILES['fantastic-four-frontier'].backdropUrl;
  }
  switch (universeId) {
    case 'xmen-earth-10005':
      return REALM_VISUAL_PROFILES['xmen-sanctuary'].backdropUrl;
    case 'spider-continuities':
    case 'ssu-earth-688':
      return REALM_VISUAL_PROFILES['spider-man-metropolis'].backdropUrl;
    case 'alternate-realities-nexus':
      return REALM_VISUAL_PROFILES['alternate-realities'].backdropUrl;
    case 'other-marvel-continuities':
      return GOTHIC_DARK_BACKDROP;
    default:
      return REALM_VISUAL_PROFILES['cosmic-space'].backdropUrl;
  }
}
