import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { Square, Volume2 } from 'lucide-react';
import {
  REALM_VISUAL_PROFILES,
  resolveMoviePosterSources,
} from '../../data/visualAssetRegistry';
import { useMovieAudioPreview } from '../../hooks/useMovieAudioPreview';
import { portalVars } from '../../utils/portalStyle';
import type { Movie, MovieEnvironmentRealm } from '../../types/multiverse';

interface MoviePosterFrameProps {
  movie: Movie;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
  showLicenseFooter?: boolean;
  priority?: boolean;
  enableAudioPreview?: boolean;
  hoverManagedByParent?: boolean;
}

interface PosterAttemptCandidate {
  src: string;
  srcSet?: string;
  mode: 'proxy' | 'direct';
  retryIndex: number;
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
 * - Routes verified TMDB posters through same-origin `/api/tmdb-image` primary (with responsive proxy srcSet)
 *   so regional ISP throttling/blocking of `image.tmdb.org` never causes missing posters or hangs.
 * - Automatically retries transient failures with short backoff before falling back to direct TMDB CDN.
 * - Preserves complete portrait poster composition without stretching (`aspect-[2/3]` + `object-contain`).
 * - Shows a loading skeleton while fetching and only renders fallback artwork if all attempts fail.
 */
export function MoviePosterFrame({
  movie,
  size = 'md',
  className = '',
  showLicenseFooter = true,
  priority = false,
  enableAudioPreview,
  hoverManagedByParent = false,
}: MoviePosterFrameProps) {
  const audioPreviewEnabled = enableAudioPreview ?? true;
  const {
    metadata: audioMeta,
    isPlaying: isPreviewPlaying,
    isLoading: isPreviewLoading,
    handlePointerEnter,
    handlePointerLeave,
    handleToggleTapPreview,
  } = useMovieAudioPreview(movie.id, { enabled: audioPreviewEnabled });

  const handlePreviewKeyDown = useCallback(
    (e: KeyboardEvent<HTMLSpanElement>) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        e.stopPropagation();
        handleToggleTapPreview();
      }
    },
    [handleToggleTapPreview],
  );
  const sources = useMemo(
    () => resolveMoviePosterSources(movie, size),
    [movie.posterPath, movie.posterUrl, movie.artworkLicenseStatus, size],
  );

  const candidates = useMemo<PosterAttemptCandidate[]>(() => {
    const list: PosterAttemptCandidate[] = [];
    if (sources.primarySrc) {
      const isProxy = sources.primarySrc.startsWith('/api/tmdb-image');
      list.push({
        src: sources.primarySrc,
        srcSet: sources.primarySrcSet,
        mode: isProxy ? 'proxy' : 'direct',
        retryIndex: 0,
      });
      // Automatic retry on transient proxy/network failure without srcSet ambiguity
      list.push({
        src: sources.primarySrc,
        srcSet: undefined,
        mode: isProxy ? 'proxy' : 'direct',
        retryIndex: 1,
      });
    }
    if (sources.fallbackSrc && sources.fallbackSrc !== sources.primarySrc) {
      list.push({
        src: sources.fallbackSrc,
        srcSet: sources.fallbackSrcSet,
        mode: 'direct',
        retryIndex: 2,
      });
    }
    return list;
  }, [sources]);

  const sourceSignature = `${movie.id}|${sources.primarySrc ?? ''}|${sources.fallbackSrc ?? ''}`;
  const [attemptState, setAttemptState] = useState<{
    signature: string;
    attemptIndex: number;
    loaded: boolean;
    failed: boolean;
  }>({
    signature: sourceSignature,
    attemptIndex: 0,
    loaded: false,
    failed: false,
  });

  const retryTimerRef = useRef<number | null>(null);

  // Synchronously reset state when movie or poster source changes (prevents stale image / opacity-0 race)
  const effectiveState =
    attemptState.signature === sourceSignature
      ? attemptState
      : {
          signature: sourceSignature,
          attemptIndex: 0,
          loaded: false,
          failed: false,
        };

  useEffect(() => {
    if (retryTimerRef.current !== null) {
      window.clearTimeout(retryTimerRef.current);
      retryTimerRef.current = null;
    }
    if (attemptState.signature !== sourceSignature) {
      setAttemptState({
        signature: sourceSignature,
        attemptIndex: 0,
        loaded: false,
        failed: false,
      });
    }
    return () => {
      if (retryTimerRef.current !== null) {
        window.clearTimeout(retryTimerRef.current);
        retryTimerRef.current = null;
      }
    };
  }, [sourceSignature, attemptState.signature]);

  const activeCandidate = candidates[effectiveState.attemptIndex] ?? null;

  const setImgRef = useCallback(
    (img: HTMLImageElement | null) => {
      if (img && img.complete && img.naturalWidth > 0) {
        setAttemptState((prev) =>
          prev.signature === sourceSignature && prev.loaded
            ? prev
            : {
                signature: sourceSignature,
                attemptIndex: effectiveState.attemptIndex,
                loaded: true,
                failed: false,
              },
        );
      }
    },
    [sourceSignature, effectiveState.attemptIndex],
  );

  const handleImageLoad = useCallback(() => {
    setAttemptState({
      signature: sourceSignature,
      attemptIndex: effectiveState.attemptIndex,
      loaded: true,
      failed: false,
    });
  }, [sourceSignature, effectiveState.attemptIndex]);

  const handleImageError = useCallback(() => {
    const nextIndex = effectiveState.attemptIndex + 1;
    if (nextIndex < candidates.length) {
      const delayMs = nextIndex === 1 ? 350 : 200;
      if (retryTimerRef.current !== null) {
        window.clearTimeout(retryTimerRef.current);
      }
      retryTimerRef.current = window.setTimeout(() => {
        retryTimerRef.current = null;
        setAttemptState({
          signature: sourceSignature,
          attemptIndex: nextIndex,
          loaded: false,
          failed: false,
        });
      }, delayMs);
      return;
    }

    console.warn('[MoviePosterFrame] Failed to load verified movie poster after retries', {
      movieId: movie.id,
      title: movie.title,
      releaseYear: movie.releaseYear,
      posterPath: movie.posterPath,
      attemptedUrl: activeCandidate?.src ?? null,
    });
    setAttemptState({
      signature: sourceSignature,
      attemptIndex: effectiveState.attemptIndex,
      loaded: false,
      failed: true,
    });
  }, [
    effectiveState.attemptIndex,
    candidates.length,
    sourceSignature,
    movie.id,
    movie.title,
    movie.releaseYear,
    movie.posterPath,
    activeCandidate?.src,
  ]);

  const showVerifiedImage = Boolean(activeCandidate) && !effectiveState.failed;

  const primary = movie.visualExperience.primaryHex || '#38BDF8';
  const accent = movie.visualExperience.accentHex || '#E2B76E';
  const realmLabel =
    REALM_VISUAL_PROFILES[movie.visualExperience.realm]?.label ?? 'Multiverse Realm';
  const focal = computeDeterministicOffset(movie.id);
  const upcoming = isUpcomingRelease(movie.releaseDate);

  const fallbackLabel = effectiveState.failed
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
      data-movie-poster-id={movie.id}
      data-audio-preview-active={isPreviewPlaying ? 'true' : 'false'}
      onPointerEnter={
        audioPreviewEnabled && !hoverManagedByParent ? handlePointerEnter : undefined
      }
      onPointerLeave={
        audioPreviewEnabled && !hoverManagedByParent ? handlePointerLeave : undefined
      }
      className={`portal-poster-frame relative aspect-[2/3] overflow-hidden rounded-xl border border-white/15 bg-[#070C18] select-none ${
        isPreviewPlaying ? 'ring-1 ring-[#38BDF8]/75' : ''
      } ${className}`}
      style={{
        boxShadow: `0 18px 45px -16px ${primary}40`,
        ...portalVars(primary, accent),
      }}
    >
      {showVerifiedImage && activeCandidate ? (
        <>
          {/* Shimmer loading skeleton while remote poster downloads */}
          {!effectiveState.loaded && (
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-b from-[#0E1930] via-[#091224] to-[#050811] animate-pulse"
            />
          )}

          {/* Preserves complete portrait poster without stretching or distortion */}
          <img
            key={`${sourceSignature}|${effectiveState.attemptIndex}`}
            ref={setImgRef}
            src={activeCandidate.src}
            srcSet={activeCandidate.srcSet}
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
            onLoad={handleImageLoad}
            onError={handleImageError}
            className={`portal-poster-img w-full h-full object-contain object-center bg-[#050811] ${
              effectiveState.loaded ? 'opacity-100' : 'opacity-0'
            }`}
          />

          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-xl ring-1 ring-inset ring-white/15"
          />
          <div aria-hidden="true" className="portal-poster-vortex" />
          <div aria-hidden="true" className="portal-poster-sheen" />
          <div aria-hidden="true" className="portal-poster-ring" />
        </>
      ) : (
        <>
          <div aria-hidden="true" className="portal-poster-vortex" />
          <div aria-hidden="true" className="portal-poster-sheen" />
          <div aria-hidden="true" className="portal-poster-ring" />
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

      {/* Compact Mobile-Tap & Desktop Audio Preview Control (never triggers parent card navigation) */}
      {audioPreviewEnabled && (
        <>
          {isPreviewPlaying && size !== 'sm' && size !== 'xs' && (
            <div
              aria-live="polite"
              className="pointer-events-none absolute top-2 left-2 right-2 z-30 flex items-center gap-1.5 rounded-md bg-[#040711]/88 backdrop-blur-md border border-[#38BDF8]/45 px-2 py-1 text-[10px] text-white shadow-lg"
            >
              <span
                className="inline-flex items-end gap-[2px] h-2.5 shrink-0"
                aria-hidden="true"
              >
                <span className="w-[2px] h-full rounded-full bg-[#38BDF8] audio-eq-bar-1" />
                <span className="w-[2px] h-full rounded-full bg-[#E2B76E] audio-eq-bar-2" />
                <span className="w-[2px] h-full rounded-full bg-[#38BDF8] audio-eq-bar-3" />
              </span>
              <span className="truncate font-medium text-[#E6F2FF]">
                {audioMeta.motifTitle}
              </span>
            </div>
          )}

          <span
            role="button"
            tabIndex={0}
            data-audio-preview-trigger={movie.id}
            onClick={handleToggleTapPreview}
            onPointerDown={(e) => e.stopPropagation()}
            onKeyDown={handlePreviewKeyDown}
            aria-label={
              isPreviewPlaying
                ? `Stop ${movie.title} audio motif preview`
                : `Preview ${movie.title} original audio motif`
            }
            aria-pressed={isPreviewPlaying}
            title={
              isPreviewPlaying
                ? `Stop motif: ${audioMeta.motifTitle}`
                : `Preview motif: ${audioMeta.motifTitle}`
            }
            className={`absolute z-30 flex items-center justify-center rounded-full border backdrop-blur-md transition-all cursor-pointer ${
              size === 'xs'
                ? 'bottom-1 right-1 w-6 h-6'
                : size === 'sm'
                  ? 'bottom-1.5 right-1.5 w-7 h-7'
                  : 'bottom-2 right-2 w-8 h-8'
            } ${
              isPreviewPlaying
                ? 'bg-[#38BDF8] border-[#7DD3FC] text-[#04060B] shadow-[0_0_16px_rgba(56,189,248,0.65)] opacity-100'
                : isPreviewLoading
                  ? 'bg-[#091224]/92 border-[#E2B76E]/75 text-[#E2B76E] opacity-100 animate-pulse'
                  : 'bg-[#050914]/82 border-white/25 text-[#D5DDEB] hover:border-[#38BDF8] hover:text-white opacity-95 sm:opacity-75 sm:hover:opacity-100 sm:group-hover:opacity-100'
            }`}
          >
            {isPreviewPlaying ? (
              <Square
                className={size === 'xs' ? 'w-2.5 h-2.5 fill-current' : 'w-3 h-3 fill-current'}
                aria-hidden="true"
              />
            ) : (
              <Volume2
                className={size === 'xs' ? 'w-3 h-3' : 'w-3.5 h-3.5'}
                aria-hidden="true"
              />
            )}
          </span>
        </>
      )}
    </div>
  );
}
