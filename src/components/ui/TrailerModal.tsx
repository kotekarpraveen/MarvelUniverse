import { useEffect } from 'react';
import { ExternalLink, ShieldCheck, X } from 'lucide-react';
import { getOfficialYouTubeEmbedUrl } from '../../data/visualAssetRegistry';
import type { Movie } from '../../types/multiverse';

interface TrailerModalProps {
  movie: Movie | null;
  onClose: () => void;
}

export function TrailerModal({ movie, onClose }: TrailerModalProps) {
  useEffect(() => {
    if (!movie) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [movie, onClose]);

  if (!movie || movie.trailerVerificationStatus !== 'verified-official' || !movie.officialTrailerUrl) {
    return null;
  }

  const embedUrl = getOfficialYouTubeEmbedUrl(movie.officialTrailerUrl);
  if (!embedUrl) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${movie.title} Official Trailer`}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#04060B]/92 p-4 sm:p-8"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl rounded-2xl border border-white/15 bg-[#070C18] overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-white/10">
          <div className="min-w-0">
            <p className="text-[11px] uppercase tracking-[0.22em] text-[#38BDF8] flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
              Verified Official Studio Trailer
              {movie.trailerChannelName ? ` · ${movie.trailerChannelName}` : ''}
            </p>
            <h3 className="font-display text-lg sm:text-xl text-white truncate mt-0.5">
              {movie.title} ({movie.releaseYear})
            </h3>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <a
              href={movie.officialTrailerUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-white/15 bg-white/[0.04] text-xs text-[#CBD5E1] hover:text-white hover:border-white/35 transition-colors"
            >
              YouTube
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close trailer modal"
              className="w-9 h-9 rounded-full border border-white/15 bg-white/[0.04] flex items-center justify-center text-[#CBD5E1] hover:text-white hover:border-white/35 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 16:9 Privacy-Enhanced Official YouTube Embed */}
        <div className="relative aspect-video bg-black">
          <iframe
            src={embedUrl}
            title={`${movie.title} — Official Trailer`}
            className="w-full h-full border-0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
          />
        </div>
      </div>
    </div>
  );
}
