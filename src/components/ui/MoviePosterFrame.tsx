import { useEffect, useRef, useState } from 'react';
import {
  REALM_VISUAL_PROFILES,
  resolveMoviePosterSrc,
  resolveMoviePosterSrcSet,
  toTmdbProxyUrl,
} from '../../data/visualAssetRegistry';
import type { Movie, MovieEnvironmentRealm } from '../../types/multiverse';

interface MoviePosterFrameProps {
  movie: Movie;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
  showLicenseFooter?: boolean;
  priority?: boolean;
}

function getContinuityShortTag(category: Movie['continuityCategory']): string {
  switch (category) {
    case 'Marvel Cinematic Universe':
      return 'MCU · EARTH-199999';
    case 'X-Men Film Continuity':
      return 'X-MEN · EARTH-10005';
    case 'Spider-Man Film Continuities':
      return 'SPIDER-MAN CONTINUITY';
    case 'Sony Spider-Man Universe':
      return 'SSU · EARTH-688';
    case 'Alternate Realities & Crossovers':
      return 'ALTERNATE REALITY';
    default:
      return 'MARVEL ARCHIVE';
  }
}

function computeDeterministicOffset(id: string): { x: number; y: number; angle: number } {
  let hash = 0;
  for (let i = 0; i < id.length; i++) {
    hash = (hash * 31 + id.charCodeAt(i)) % 10000;
  }
  const x = 28 + (hash % 44);
  const y = 20 + (Math.floor(hash / 13) % 36);
  const angle = (hash % 36) * 10;
  return { x, y, angle };
}

function isUpcomingRelease(releaseDate: string): boolean {
  const parsed = Date.parse(releaseDate);
  return !Number.isNaN(parsed) && parsed > Date.now();
}

function RealmGeometricMotif({
  realm,
  primary,
  accent,
  angle,
}: {
  realm: MovieEnvironmentRealm;
  primary: string;
  accent: string;
  angle: number;
}) {
  return (
    <svg
      viewBox="0 0 160 160"
      aria-hidden="true"
      className="w-[74%] h-auto opacity-45 pointer-events-none"
      style={{ filter: `drop-shadow(0 0 14px ${primary}55)` }}
    >
      {realm === 'wakanda-vibranium' && (
        <g stroke={accent} fill="none" strokeWidth="1.2">
          <polygon points="80,14 136,47 136,113 80,146 24,113 24,47" stroke={primary} />
          <polygon points="80,30 122,55 122,105 80,130 38,105 38,55" />
          <path d="M 46 66 L 80 86 L 114 66 M 46 84 L 80 104 L 114 84" strokeWidth="1.5" />
        </g>
      )}
      {realm === 'mystic-sanctum' && (
        <g stroke={primary} fill="none" strokeWidth="1.15" transform={`rotate(${angle % 45} 80 80)`}>
          <circle cx="80" cy="80" r="60" />
          <circle cx="80" cy="80" r="44" stroke={accent} strokeDasharray="4 4" />
          <rect x="40" y="40" width="80" height="80" />
          <rect x="40" y="40" width="80" height="80" transform="rotate(45 80 80)" stroke={accent} />
        </g>
      )}
      {realm === 'spider-man-metropolis' && (
        <g stroke={primary} fill="none" strokeWidth="1.1">
          <circle cx="80" cy="80" r="58" strokeOpacity="0.65" />
          <circle cx="80" cy="80" r="36" stroke={accent} strokeOpacity="0.7" />
          <circle cx="80" cy="80" r="16" />
          <line x1="80" y1="16" x2="80" y2="144" />
          <line x1="16" y1="80" x2="144" y2="80" />
          <line x1="34" y1="34" x2="126" y2="126" />
          <line x1="126" y1="34" x2="34" y2="126" />
        </g>
      )}
      {realm === 'xmen-sanctuary' && (
        <g stroke={primary} fill="none" strokeWidth="1.4">
          <circle cx="80" cy="80" r="56" />
          <circle cx="80" cy="80" r="47" stroke={accent} strokeOpacity="0.6" />
          <line x1="40" y1="40" x2="120" y2="120" strokeWidth="2.2" />
          <line x1="120" y1="40" x2="40" y2="120" strokeWidth="2.2" />
        </g>
      )}
      {realm === 'fantastic-four-frontier' && (
        <g stroke={primary} fill="none" strokeWidth="1.2">
          <ellipse cx="80" cy="80" rx="64" ry="26" transform="rotate(-24 80 80)" />
          <ellipse cx="80" cy="80" rx="64" ry="26" transform="rotate(24 80 80)" stroke={accent} />
          <circle cx="80" cy="80" r="30" strokeWidth="1.4" />
        </g>
      )}
      {realm === 'alternate-realities' && (
        <g stroke={primary} fill="none" strokeWidth="1.2">
          <polygon points="80,14 142,80 80,146 18,80" />
          <polygon points="80,32 126,80 80,128 34,80" stroke={accent} />
          <path d="M 24 54 L 80 80 L 136 54 M 24 106 L 80 80 L 136 106" strokeOpacity="0.65" />
        </g>
      )}
      {realm === 'earth-metropolis' && (
        <g stroke={primary} fill="none" strokeWidth="1.2">
          <circle cx="80" cy="80" r="56" strokeOpacity="0.7" />
          <line x1="36" y1="126" x2="80" y2="26" stroke={accent} strokeWidth="1.7" />
          <line x1="124" y1="126" x2="80" y2="26" stroke={accent} strokeWidth="1.7" />
          <line x1="48" y1="92" x2="112" y2="92" />
        </g>
      )}
      {realm === 'cosmic-space' && (
        <g stroke={primary} fill="none" strokeWidth="1.2">
          <circle cx="80" cy="80" r="58" strokeDasharray="16 6" />
          <circle cx="80" cy="80" r="40" stroke={accent} />
          <ellipse cx="80" cy="80" rx="68" ry="18" transform={`rotate(${(angle % 40) - 20} 80 80)`} />
        </g>
      )}
    </svg>
  );
}

/**
 * MoviePosterFrame — 2:3 Portrait Theatrical Movie Poster System.
 * - Constructs documented provider CDN URLs & responsive srcSets from verified `posterPath` / `posterUrl`.
 * - Automatically retries via same-origin `/api/tmdb-image` edge proxy if direct `image.tmdb.org` is blocked by an ISP.
 * - Preserves complete portrait poster composition without stretching (`aspect-[2/3]` + `object-contain`).
 * - Shows a loading skeleton while fetching and gracefully falls back on load error without a broken icon.
 * - Never substitutes a shared cosmic backdrop photo or unrelated movie artwork as a movie poster.
 */
export function MoviePosterFrame({
  movie,
  size = 'md',
  className = '',
  showLicenseFooter = true,
  priority = false,
}: MoviePosterFrameProps) {
  const directSrc = resolveMoviePosterSrc(movie, size);
  const directSrcSet = resolveMoviePosterSrcSet(movie);
  const proxySrc = toTmdbProxyUrl(directSrc);

  const [useProxy, setUseProxy] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const imgRef = useRef<HTMLImageElement | null>(null);

  const activeSrc = useProxy ? proxySrc : directSrc;
  const activeSrcSet = useProxy ? undefined : directSrcSet;

  useEffect(() => {
    setUseProxy(false);
    setFailed(false);
    setLoaded(false);
  }, [directSrc]);

  // Handle cached images that finish loading synchronously before onLoad fires
  useEffect(() => {
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth > 0) {
      setLoaded(true);
    }
  }, [activeSrc]);

  const handleImageError = () => {
    if (!useProxy && proxySrc) {
      setUseProxy(true);
      setLoaded(false);
      return;
    }
    setFailed(true);
  };

  const showVerifiedImage = Boolean(activeSrc) && !failed;

  const primary = movie.visualExperience.primaryHex || '#38BDF8';
  const accent = movie.visualExperience.accentHex || '#E2B76E';
  const realmLabel =
    REALM_VISUAL_PROFILES[movie.visualExperience.realm]?.label ?? 'Multiverse Realm';
  const focal = computeDeterministicOffset(movie.id);
  const upcoming = isUpcomingRelease(movie.releaseDate);

  const fallbackLabel = failed
    ? 'Poster Unavailable · Fallback View'
    : upcoming
      ? 'Upcoming · Official Poster Pending'
      : 'Official Poster Pending Sync';

  const titleClasses =
    size === 'xs'
      ? 'text-[10px] leading-tight'
      : size === 'sm'
        ? 'text-xs leading-snug'
        : size === 'lg'
          ? 'text-xl sm:text-2xl leading-tight'
          : 'text-sm sm:text-base leading-snug';

  const paddingClasses =
    size === 'xs'
      ? 'p-2'
      : size === 'sm'
        ? 'p-2.5'
        : size === 'lg'
          ? 'p-5'
          : 'p-3.5';

  return (
    <div
      className={`relative aspect-[2/3] overflow-hidden rounded-xl border border-white/15 bg-[#070C18] select-none ${className}`}
      style={{
        boxShadow: `0 18px 45px -16px ${primary}40`,
      }}
    >
      {showVerifiedImage && activeSrc ? (
        <>
          {/* Shimmer loading skeleton while remote poster downloads */}
          {!loaded && (
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-b from-[#0E1930] via-[#091224] to-[#050811] animate-pulse"
            />
          )}

          {/* Preserves complete portrait poster without stretching or distortion */}
          <img
            ref={imgRef}
            src={activeSrc}
            srcSet={activeSrcSet}
            alt={movie.imageAlt || `${movie.title} (${movie.releaseYear}) theatrical movie poster`}
            loading={priority ? 'eager' : 'lazy'}
            decoding="async"
            sizes={
              size === 'lg'
                ? '(max-width: 640px) 220px, 280px'
                : size === 'md'
                  ? '(max-width: 640px) 150px, 200px'
                  : size === 'sm'
                    ? '120px'
                    : '80px'
            }
            referrerPolicy="no-referrer"
            onLoad={() => setLoaded(true)}
            onError={handleImageError}
            className={`w-full h-full object-contain object-center bg-[#050811] transition-opacity duration-500 ${
              loaded ? 'opacity-100' : 'opacity-0'
            }`}
          />

          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-xl ring-1 ring-inset ring-white/15"
          />
        </>
      ) : (
        <>
          {/* Pure bespoke CSS architectural gradient — never substitutes a generic cosmic backdrop photo */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background: `radial-gradient(circle at ${focal.x}% ${focal.y}%, ${primary}42 0%, ${accent}18 36%, #070C18 76%, #04060B 100%)`,
            }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background: `linear-gradient(180deg, rgba(4,6,11,0.55) 0%, transparent 40%, rgba(4,6,11,0.92) 86%, #04060B 100%)`,
            }}
          />

          {/* Realm-specific geometric crest motif */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 flex items-center justify-center pb-6"
          >
            <RealmGeometricMotif
              realm={movie.visualExperience.realm}
              primary={primary}
              accent={accent}
              angle={focal.angle}
            />
          </div>

          {/* Theatrical 2:3 Poster Fallback Typography Stack */}
          <div
            className={`relative z-10 h-full flex flex-col justify-between ${paddingClasses}`}
          >
            {/* Top continuity & phase header */}
            <div className="flex items-start justify-between gap-1.5">
              <div className="min-w-0">
                <p
                  className={`font-semibold uppercase tracking-[0.2em] truncate ${
                    size === 'xs' ? 'text-[7px]' : size === 'sm' ? 'text-[8px]' : 'text-[9px]'
                  }`}
                  style={{ color: accent }}
                >
                  {getContinuityShortTag(movie.continuityCategory)}
                </p>
                {size !== 'xs' && (
                  <p
                    className={`mt-0.5 uppercase tracking-[0.16em] text-[#CBD5E1]/85 truncate ${
                      size === 'sm' ? 'text-[8px]' : 'text-[10px]'
                    }`}
                  >
                    {movie.phaseLabel}
                  </p>
                )}
              </div>
              <span
                className={`shrink-0 font-mono text-white/90 ${
                  size === 'xs' ? 'text-[8px]' : size === 'sm' ? 'text-[10px]' : 'text-xs'
                }`}
              >
                {movie.releaseYear}
              </span>
            </div>

            {/* Bottom theatrical title block */}
            <div>
              {size === 'lg' && (
                <p className="text-[10px] uppercase tracking-[0.22em] text-[#CBD5E1]/85 mb-1.5">
                  {realmLabel}
                </p>
              )}
              <div
                className="w-8 h-[2px] mb-2"
                style={{ backgroundColor: primary }}
              />
              <h4
                className={`font-display font-bold tracking-[0.04em] text-white line-clamp-3 ${titleClasses}`}
              >
                {movie.title}
              </h4>

              {size !== 'xs' && size !== 'sm' && (
                <p className="mt-1.5 text-[10px] tracking-[0.12em] uppercase text-[#94A3B8] truncate">
                  Dir. {movie.director}
                  {movie.runtimeMinutes ? ` · ${movie.runtimeMinutes}m` : ''}
                </p>
              )}

              {showLicenseFooter && size !== 'xs' && (
                <p
                  className={`mt-2 pt-1.5 border-t border-white/10 uppercase tracking-[0.14em] text-[#94A3B8]/85 truncate ${
                    size === 'sm' ? 'text-[7px]' : 'text-[8px]'
                  }`}
                >
                  {fallbackLabel}
                </p>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
