import { useEffect, useRef, useState } from 'react';
import { toTmdbProxyUrl } from '../../data/visualAssetRegistry';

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
  const proxySrc = toTmdbProxyUrl(src);
  const [useProxy, setUseProxy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const imgRef = useRef<HTMLImageElement | null>(null);

  const activeSrc = useProxy && proxySrc ? proxySrc : src;

  useEffect(() => {
    setUseProxy(false);
    setFailed(false);
    setLoaded(false);
  }, [src]);

  useEffect(() => {
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth > 0) {
      setLoaded(true);
    }
  }, [activeSrc]);

  const handleError = () => {
    if (!useProxy && proxySrc) {
      setUseProxy(true);
      setLoaded(false);
      return;
    }
    setFailed(true);
  };

  return (
    <div
      className={`relative overflow-hidden bg-[#091122] ${className}`}
      style={{
        backgroundImage: `radial-gradient(circle at 50% 25%, ${accentHex}2E, #091122 72%)`,
      }}
    >
      {/* Loading skeleton shimmer */}
      {!loaded && !failed && (
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-br from-[#0F1B33] via-[#091122] to-[#0B1529] animate-pulse"
        />
      )}

      {!failed ? (
        <img
          ref={imgRef}
          src={activeSrc}
          alt={alt}
          referrerPolicy="no-referrer"
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          onLoad={() => setLoaded(true)}
          onError={handleError}
          className={`${imgClassName} transition-opacity duration-500 ${
            loaded ? 'opacity-100' : 'opacity-0'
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

      {caption && !failed && (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#04060B]/92 via-[#04060B]/50 to-transparent px-3 pt-6 pb-2">
          <p className="text-[10px] tracking-[0.14em] uppercase text-[#94A3B8] truncate">
            {caption}
          </p>
        </div>
      )}
    </div>
  );
}
