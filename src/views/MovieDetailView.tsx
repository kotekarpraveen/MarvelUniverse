import {
  ArrowLeft,
  Bookmark,
  Check,
  CheckCircle2,
  ExternalLink,
  Info,
} from 'lucide-react';
import {
  CHARACTER_BY_ID,
  MOVIE_BY_ID,
  SAGA_BY_ID,
  UNIVERSE_BY_ID,
} from '../data';
import { ResilientPortrait } from '../components/ui/ResilientPortrait';
import type { Movie } from '../types/multiverse';

interface MovieDetailViewProps {
  movie: Movie;
  inWatchlist: boolean;
  isWatched: boolean;
  onToggleWatchlist: (movieId: string) => void;
  onToggleWatched: (movieId: string) => void;
  onBack: () => void;
  onOpenUniverse: (universeId: string) => void;
  onOpenCharacter: (characterId: string) => void;
  onOpenMovie: (movieId: string) => void;
  onOpenChronology: () => void;
}

export function MovieDetailView({
  movie,
  inWatchlist,
  isWatched,
  onToggleWatchlist,
  onToggleWatched,
  onBack,
  onOpenUniverse,
  onOpenCharacter,
  onOpenMovie,
  onOpenChronology,
}: MovieDetailViewProps) {
  const universe = UNIVERSE_BY_ID[movie.universeId];
  const saga = SAGA_BY_ID[movie.sagaId];
  const characters = movie.mainCharacterIds
    .map((id) => CHARACTER_BY_ID[id])
    .filter(Boolean);
  const connectedMovies = movie.connectedMovieIds
    .map((id) => MOVIE_BY_ID[id])
    .filter(Boolean);

  return (
    <main className="relative z-10 min-h-screen pt-24 pb-20 px-4 sm:px-8">
      <div className="mx-auto max-w-[1220px] space-y-10">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#080E1C]/90 border border-white/12 text-xs font-medium text-[#D5DDEB] hover:text-white cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Back to Movie Chronicles</span>
        </button>

        {/* Cinematic Film Hero Environment Panel */}
        <section className="rounded-2xl bg-[#070C18]/88 border border-white/12 p-6 sm:p-10 space-y-6">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#A8B3C7]">
            <button
              type="button"
              onClick={() => onOpenUniverse(movie.universeId)}
              className="font-mono-tabular hover:underline cursor-pointer"
              style={{ color: movie.visualExperience.primaryHex }}
            >
              {universe?.designation ?? movie.continuityCategory}
            </button>
            <span aria-hidden="true">·</span>
            <span>{movie.phaseLabel}</span>
            {saga && (
              <>
                <span aria-hidden="true">·</span>
                <span>{saga.name}</span>
              </>
            )}
          </div>

          <h1 className="font-display text-3xl sm:text-5xl lg:text-6xl font-semibold text-white tracking-wide text-balance-safe">
            {movie.title}
          </h1>

          {/* Clean Unboxed Verified Metadata Strip */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs sm:text-sm text-[#C1CCDF]">
            <span className="font-mono-tabular">Released {movie.releaseDate}</span>
            <span aria-hidden="true">·</span>
            <span>Director: {movie.director}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular">
              {movie.runtimeMinutes ? `${movie.runtimeMinutes} minutes` : 'Runtime unverified'}
            </span>
            <span aria-hidden="true">·</span>
            <span>{movie.continuityCategory}</span>
          </div>

          <p className="text-base text-[#E2E8F5] leading-relaxed max-w-3xl">
            {movie.storySummary}
          </p>

          {/* Actions: Watchlist, Watched, Official Trailer Link (Zero invented OTT links) */}
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => onToggleWatchlist(movie.id)}
              className={`h-11 px-5 rounded-lg text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer ${
                inWatchlist
                  ? 'bg-[#38BDF8] text-[#04060B]'
                  : 'bg-white/10 text-white hover:bg-white/16 border border-white/12'
              }`}
            >
              {inWatchlist ? <Check className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
              <span>{inWatchlist ? 'Saved in Watchlist' : 'Add to Watchlist'}</span>
            </button>

            <button
              type="button"
              onClick={() => onToggleWatched(movie.id)}
              className={`h-11 px-5 rounded-lg border text-sm font-medium inline-flex items-center gap-2 transition-colors cursor-pointer ${
                isWatched
                  ? 'bg-[#E2B76E]/20 border-[#E2B76E]/70 text-[#E2B76E]'
                  : 'bg-[#091020] border-white/12 text-[#D5DDEB] hover:text-white'
              }`}
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{isWatched ? 'Marked as Watched' : 'Mark as Watched'}</span>
            </button>

            <a
              href={movie.officialTrailerUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="h-11 px-5 rounded-lg border border-white/14 bg-[#091020] hover:border-[#38BDF8]/60 text-sm font-medium text-white inline-flex items-center gap-2 transition-colors"
            >
              <span>Official Trailer Search</span>
              <ExternalLink className="w-4 h-4 text-[#38BDF8]" aria-hidden="true" />
            </a>
          </div>
        </section>

        {/* Chronology Position & Continuity Confidence */}
        <section className="rounded-xl bg-[#070C18]/90 border border-white/10 p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="flex items-center gap-2 text-xs text-[#A8B3C7]">
              <Info className="w-4 h-4 text-[#E2B76E] shrink-0" aria-hidden="true" />
              <span className="font-mono-tabular text-white">
                Timeline Position #{movie.chronologyOrder} · {movie.chronologyEra}
              </span>
              <span aria-hidden="true">·</span>
              <span className="capitalize">
                Chronology confidence: {movie.chronologyConfidence}
              </span>
            </div>
            <p className="text-sm text-[#B8C4D8] leading-relaxed">
              {movie.chronologyNote}
            </p>
          </div>

          <button
            type="button"
            onClick={onOpenChronology}
            className="h-10 px-4 rounded-lg bg-white/8 hover:bg-[#38BDF8] hover:text-[#04060B] text-white text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors self-start md:self-center"
          >
            Inspect in Story Chronology
          </button>
        </section>

        {/* Main Characters & Connected Films */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="space-y-4">
            <h2 className="font-display text-xl text-white tracking-wide border-b border-white/10 pb-3">
              Featured Characters
            </h2>
            {characters.length === 0 ? (
              <p className="text-sm text-[#A8B3C7]">
                This independent film stands outside our core six hero gateways; additional character dossiers are planned for Phase 2 expansion.
              </p>
            ) : (
              <div className="space-y-3">
                {characters.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => onOpenCharacter(c.id)}
                    className="w-full p-3.5 rounded-xl bg-[#070C18]/90 border border-white/10 hover:border-[#38BDF8]/55 flex items-center gap-4 text-left transition-colors cursor-pointer"
                  >
                    <ResilientPortrait
                      src={c.portraitUrl}
                      alt={c.name}
                      accentHex={c.accentHex}
                      fallbackTitle={c.name}
                      className="w-16 h-20 rounded-lg shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="font-display text-base font-semibold text-white">
                        {c.name}
                      </div>
                      <div className="text-xs text-[#A8B3C7] mt-0.5">{c.role}</div>
                      <div className="text-xs text-[#8B98B0] mt-1 line-clamp-1">
                        {c.alias}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-4">
            <h2 className="font-display text-xl text-white tracking-wide border-b border-white/10 pb-3">
              Connected Films in the Multiverse
            </h2>
            <div className="space-y-3">
              {connectedMovies.map((cm) => (
                <button
                  key={cm.id}
                  type="button"
                  onClick={() => onOpenMovie(cm.id)}
                  className="w-full p-4 rounded-xl bg-[#070C18]/90 border border-white/10 hover:border-white/30 text-left transition-colors cursor-pointer space-y-1"
                >
                  <div className="text-xs font-mono-tabular text-[#8B98B0]">
                    {cm.releaseYear} · {cm.continuityCategory}
                  </div>
                  <div className="font-display text-base font-semibold text-white">
                    {cm.title}
                  </div>
                  <p className="text-xs text-[#A8B3C7] line-clamp-2">
                    {cm.storySummary}
                  </p>
                </button>
              ))}
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
