import { useState } from 'react';

interface ResilientPortraitProps {
  src: string;
  alt: string;
  accentHex?: string;
  className?: string;
  imgClassName?: string;
  fallbackTitle?: string;
}

export function ResilientPortrait({
  src,
  alt,
  accentHex = '#38BDF8',
  className = '',
  imgClassName = 'w-full h-full object-cover object-top',
  fallbackTitle,
}: ResilientPortraitProps) {
  const [failed, setFailed] = useState(false);

  return (
    <div
      className={`relative overflow-hidden bg-[#091122] ${className}`}
      style={{
        backgroundImage: `radial-gradient(circle at 50% 25%, ${accentHex}2E, #091122 72%)`,
      }}
    >
      {!failed ? (
        <img
          src={src}
          alt={alt}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setFailed(true)}
          className={imgClassName}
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
        </div>
      )}
    </div>
  );
}
