import { useEffect, useState } from 'react';
import {
  REALM_VISUAL_PROFILES,
  resolveMoviePosterSrc,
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
  const x = 34 + (hash % 33); // 34%..66%
  const y = 24 + ((Math.floor(hash / 13)) % 30); // 24%..53%
  const angle = (hash % 36) * 10;
  return { x, y, angle };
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
      className="w-[74%] h-auto opacity-40 pointer-events-none"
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
 * - Renders authorized commercial studio key art directly when `posterUrl` or `posterPath`
 *   is populated and `artworkLicenseStatus === 'authorized-licensed'`.
 * - Otherwise renders a bespoke, movie-specific 2:3 theatrical concept poster built from
 *   the movie's realm backdrop, deterministic focal crop, movie-unique primary/accent grade,
 *   realm-specific geometric crest motif, theatrical title stack, and honest concept disclosure.
 */
export function MoviePosterFrame({
  movie,
  size = 'md',
  className = '',
  showLicenseFooter = true,
  priority = false,
}: MoviePosterFrameProps) {
  const authorizedSrc = resolveMoviePosterSrc(movie);
  const hasAuthorizedPoster = Boolean(authorizedSrc);

  const imageSrc =
    authorizedSrc ??
    movie.backdropUrl ??
    REALM_VISUAL_PROFILES[movie.visualExperience.realm]?.backdropUrl;

  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setLoaded(false);
    setFailed(false);
  }, [imageSrc]);

  const primary = movie.visualExperience.primaryHex || '#38BDF8';
  const accent = movie.visualExperience.accentHex || '#E2B76E';
  const realmLabel =
    REALM_VISUAL_PROFILES[movie.visualExperience.realm]?.label ?? 'Multiverse Realm';
  const focal = computeDeterministicOffset(movie.id);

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
      {/* Loading skeleton */}
      {!loaded && !failed && (
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-[#0E1930] via-[#070C18] to-[#050811] animate-pulse"
        />
      )}

      {/* Visual artwork layer */}
      {!failed && imageSrc ? (
        <img
          src={imageSrc}
          alt={movie.imageAlt || `${movie.title} (${movie.releaseYear}) poster artwork`}
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          sizes={
            size === 'lg'
              ? '(max-width: 640px) 220px, 260px'
              : size === 'md'
                ? '(max-width: 640px) 150px, 190px'
                : '96px'
          }
          referrerPolicy="no-referrer"
          onLoad={() => setLoaded(true)}
          onError={() => setFailed(true)}
          style={
            hasAuthorizedPoster
              ? undefined
              : { objectPosition: `${focal.x}% ${focal.y}%` }
          }
          className={`w-full h-full object-cover transition-opacity duration-500 ${
            hasAuthorizedPoster ? 'object-center' : 'scale-105'
          } ${loaded ? 'opacity-100' : 'opacity-0'}`}
        />
      ) : (
        <div
          className="w-full h-full"
          style={{
            backgroundImage: `radial-gradient(circle at ${focal.x}% ${focal.y}%, ${primary}66, #070C18 72%)`,
          }}
        />
      )}

      {/* Authorized licensed poster mode shows pure poster with crisp frame edge */}
      {hasAuthorizedPoster ? (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-xl ring-1 ring-inset ring-white/15"
        />
      ) : (
        <>
          {/* Bespoke movie-specific theatrical color grading & atmospheric vignette */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background: `linear-gradient(180deg, rgba(4,6,11,0.74) 0%, ${primary}30 34%, rgba(4,6,11,0.22) 52%, rgba(4,6,11,0.93) 84%, #04060B 100%)`,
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

          {/* Theatrical 2:3 Poster Typography Stack */}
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
                  Concept Key Art · Official poster pending license
                </p>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
