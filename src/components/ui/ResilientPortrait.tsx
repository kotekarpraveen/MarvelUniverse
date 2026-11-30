import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toDirectTmdbUrl, toTmdbProxyUrl } from '../../data/visualAssetRegistry';

interface ResilientPortraitProps {
  src: string;
  alt: string;
  accentHex?: string;
  className?: string;
  imgClassName?: string;
  fallbackTitle?: string;
  /** Optional subtle caption displayed at bottom-left for transparent artwork attribution */
  caption?: string;
  priority?: boolean;
}

export function ResilientPortrait({
  src,
  alt,
  accentHex = '#38BDF8',
  className = '',
  imgClassName = 'w-full h-full object-cover object-top',
  fallbackTitle,
  caption,
  priority = false,
}: ResilientPortraitProps) {
  const candidates = useMemo<string[]>(() => {
    const trimmed = src.trim();
    if (!trimmed) return [];
    const proxyUrl = toTmdbProxyUrl(trimmed);
    const directUrl = toDirectTmdbUrl(trimmed);
    const list: string[] = [];

    if (proxyUrl) {
      // Proxy primary + 1 automatic retry before direct TMDB CDN fallback
      list.push(proxyUrl);
      list.push(proxyUrl);
      if (directUrl && directUrl !== proxyUrl) {
        list.push(directUrl);
      }
      return list;
    }

    list.push(trimmed);
    return list;
  }, [src]);

  const sourceSignature = src.trim();
  const [state, setState] = useState<{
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

  const effectiveState =
    state.signature === sourceSignature
      ? state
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
    if (state.signature !== sourceSignature) {
      setState({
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
  }, [sourceSignature, state.signature]);

  const activeSrc = candidates[effectiveState.attemptIndex] ?? null;

  const setImgRef = useCallback(
    (img: HTMLImageElement | null) => {
      if (img && img.complete && img.naturalWidth > 0) {
        setState((prev) =>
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

  const handleLoad = useCallback(() => {
    setState({
      signature: sourceSignature,
      attemptIndex: effectiveState.attemptIndex,
      loaded: true,
      failed: false,
    });
  }, [sourceSignature, effectiveState.attemptIndex]);

  const handleError = useCallback(() => {
    const nextIndex = effectiveState.attemptIndex + 1;
    if (nextIndex < candidates.length) {
      const delayMs = nextIndex === 1 ? 350 : 200;
      if (retryTimerRef.current !== null) {
        window.clearTimeout(retryTimerRef.current);
      }
      retryTimerRef.current = window.setTimeout(() => {
        retryTimerRef.current = null;
        setState({
          signature: sourceSignature,
          attemptIndex: nextIndex,
          loaded: false,
          failed: false,
        });
      }, delayMs);
      return;
    }
    setState({
      signature: sourceSignature,
      attemptIndex: effectiveState.attemptIndex,
      loaded: false,
      failed: true,
    });
  }, [effectiveState.attemptIndex, candidates.length, sourceSignature]);

  return (
    <div
      className={`relative overflow-hidden bg-[#091122] ${className}`}
      style={{
        backgroundImage: `radial-gradient(circle at 50% 25%, ${accentHex}2E, #091122 72%)`,
      }}
    >
      {/* Loading skeleton shimmer */}
      {!effectiveState.loaded && !effectiveState.failed && activeSrc && (
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-br from-[#0F1B33] via-[#091122] to-[#0B1529] animate-pulse"
        />
      )}

      {!effectiveState.failed && activeSrc ? (
        <img
          key={`${sourceSignature}|${effectiveState.attemptIndex}`}
          ref={setImgRef}
          src={activeSrc}
          alt={alt}
          referrerPolicy="no-referrer"
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          onLoad={handleLoad}
          onError={handleError}
          className={`${imgClassName} transition-opacity duration-300 ${
            effectiveState.loaded ? 'opacity-100' : 'opacity-0'
          }`}
        />
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center">
          <div
            className="w-16 h-16 rounded-full border border-white/20 mb-3 flex items-center justify-center font-display text-xl text-white/80"
            style={{ boxShadow: `0 0 28px ${accentHex}40` }}
          >
            {(fallbackTitle ?? alt).slice(0, 1)}
          </div>
          <span className="font-display text-sm tracking-wide text-white/85">
            {fallbackTitle ?? alt}
          </span>
          <span className="mt-1 text-[10px] uppercase tracking-[0.2em] text-[#94A3B8]">
            Artwork fallback
          </span>
        </div>
      )}

      {caption && !effectiveState.failed && (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 bg-gradient-to-t from-[#04060B]/95 via-[#04060B]/65 to-transparent px-3 pt-7 pb-2">
          <p className="text-[10px] tracking-[0.12em] uppercase text-[#CBD5E1] truncate">
            {caption}
          </p>
        </div>
      )}
    </div>
  );
}

