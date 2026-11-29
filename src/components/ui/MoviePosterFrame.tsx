import { useEffect, useState } from 'react';
import { REALM_VISUAL_PROFILES } from '../../data/visualAssetRegistry';
import type { Movie } from '../../types/multiverse';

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
      return 'MARVELLOUS ARCHIVE';
  }
}

/**
 * MoviePosterFrame — 2:3 Portrait Theatrical Movie Poster System.
 * - Renders authorized commercial studio key art directly when `movie.posterUrl` is
 *   populated and `movie.artworkLicenseStatus === 'authorized-licensed'`.
 * - Otherwise renders a bespoke, movie-specific 2:3 theatrical concept poster built from
 *   the movie's realm backdrop, movie-unique primary/accent color grade, theatrical title
 *   treatment, universe designation, phase/saga kicker, and honest concept-poster disclosure.
 */
export function MoviePosterFrame({
  movie,
  size = 'md',
  className = '',
  showLicenseFooter = true,
  priority = false,
}: MoviePosterFrameProps) {
  const hasAuthorizedPoster =
    movie.artworkLicenseStatus === 'authorized-licensed' && Boolean(movie.posterUrl);

  const imageSrc = hasAuthorizedPoster
    ? (movie.posterUrl as string)
    : movie.backdropUrl || REALM_VISUAL_PROFILES[movie.visualExperience.realm]?.backdropUrl;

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
          referrerPolicy="no-referrer"
          onLoad={() => setLoaded(true)}
          onError={() => setFailed(true)}
          className={`w-full h-full object-cover transition-opacity duration-500 ${
            hasAuthorizedPoster ? 'object-center' : 'object-center scale-105'
          } ${loaded ? 'opacity-100' : 'opacity-0'}`}
        />
      ) : (
        <div
          className="w-full h-full"
          style={{
            backgroundImage: `radial-gradient(circle at 50% 24%, ${primary}55, #070C18 72%)`,
          }}
        />
      )}

      {/* Authorized licensed poster mode shows pure poster with subtle frame edge */}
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
              background: `linear-gradient(180deg, rgba(4,6,11,0.72) 0%, ${primary}28 32%, rgba(4,6,11,0.22) 52%, rgba(4,6,11,0.92) 84%, #04060B 100%)`,
            }}
          />

          {/* Subtle geometric continuity horizon ring motif */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 flex items-center justify-center"
          >
            <div
              className="w-[72%] aspect-square rounded-full border opacity-35"
              style={{
                borderColor: accent,
                boxShadow: `inset 0 0 36px ${primary}35, 0 0 28px ${primary}25`,
              }}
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
