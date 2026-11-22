import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  Check,
  CheckCircle2,
  Volume2,
} from 'lucide-react';
import { getMoviesByReleaseDate, UNIVERSE_BY_ID } from '../data';
import { ResilientPortrait } from '../components/ui/ResilientPortrait';
import type { ContinuityCategory, Movie } from '../types/multiverse';

interface MovieExplorerViewProps {
  watchlist: string[];
  watched: string[];
  audioEnabled: boolean;
  onActiveMovieChange: (movie: Movie) => void;
  onOpenMovie: (movieId: string) => void;
  onToggleWatchlist: (movieId: string) => void;
  onToggleWatched: (movieId: string) => void;
  onToggleAudio: () => void;
}

const CONTINUITY_FILTERS: ('All' | ContinuityCategory)[] = [
  'All',
  'Marvel Cinematic Universe',
  'X-Men Film Continuity',
  'Spider-Man Film Continuities',
  'Alternate Realities & Crossovers',
  'Other Marvel Film Continuities',
];

export function MovieExplorerView({
  watchlist,
  watched,
  audioEnabled,
  onActiveMovieChange,
  onOpenMovie,
  onToggleWatchlist,
  onToggleWatched,
  onToggleAudio,
}: MovieExplorerViewProps) {
  const [filter, setFilter] = useState<'All' | ContinuityCategory>('All');
  const allMovies = useMemo(() => getMoviesByReleaseDate(), []);

  const filteredMovies = useMemo(() => {
    if (filter === 'All') return allMovies;
    return allMovies.filter((m) => m.continuityCategory === filter);
  }, [allMovies, filter]);

  const [activeMovieId, setActiveMovieId] = useState<string>(
    filteredMovies[0]?.id ?? allMovies[0].id,
  );
  const sectionRefs = useRef<Record<string, HTMLElement | null>>({});

  useEffect(() => {
    if (filteredMovies.length > 0 && !filteredMovies.some((m) => m.id === activeMovieId)) {
      setActiveMovieId(filteredMovies[0].id);
    }
  }, [filteredMovies, activeMovieId]);

  // Observe active cinematic film chapter while scrolling to morph 3D environment & crossfade audio
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        let bestEntry: IntersectionObserverEntry | null = null;
        for (const entry of entries) {
          if (
            entry.isIntersecting &&
            (!bestEntry || entry.intersectionRatio > bestEntry.intersectionRatio)
          ) {
            bestEntry = entry;
          }
        }
        if (bestEntry) {
          const id = bestEntry.target.getAttribute('data-movie-id');
          if (id) setActiveMovieId(id);
        }
      },
      { threshold: [0.35, 0.55, 0.75] },
    );

    filteredMovies.forEach((m) => {
      const el = sectionRefs.current[m.id];
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, [filteredMovies]);

  const activeMovie =
    filteredMovies.find((m) => m.id === activeMovieId) ?? filteredMovies[0];

  useEffect(() => {
    if (activeMovie) {
      onActiveMovieChange(activeMovie);
    }
  }, [activeMovie, onActiveMovieChange]);

  const scrollToMovie = (movieId: string) => {
    setActiveMovieId(movieId);
    const el = sectionRefs.current[movieId];
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  return (
    <main className="relative z-10 min-h-screen pt-20 pb-28 px-4 sm:px-8">
      <div className="mx-auto max-w-[1320px]">
        {/* Editorial Intro & Filter Bar */}
        <header className="pt-4 pb-8 space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div className="space-y-1.5">
              <p className="text-xs tracking-[0.22em] uppercase text-[#38BDF8]">
                Cinematic Environment Scroll
              </p>
              <h1 className="font-display text-3xl sm:text-5xl font-semibold text-white tracking-wide">
                Multiverse Film Chronicles
              </h1>
              <p className="text-sm text-[#A8B3C7] max-w-2xl">
                Scroll through verified Marvel film realms. As each chapter enters focus, the live 3D cosmic environment and ambient soundscape morph automatically.
              </p>
            </div>

            {!audioEnabled && (
              <button
                type="button"
                onClick={onToggleAudio}
                className="self-start lg:self-auto inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#080E1C]/92 border border-[#E2B76E]/45 text-xs font-medium text-[#E2B76E] hover:bg-[#E2B76E]/15 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Volume2 className="w-4 h-4" aria-hidden="true" />
                <span>Enable Ambient Crossfade Score</span>
              </button>
            )}
          </div>

          <div
            className="flex items-center gap-1.5 overflow-x-auto pb-1"
            role="tablist"
            aria-label="Filter movies by continuity"
          >
            {CONTINUITY_FILTERS.map((cat) => (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={filter === cat}
                onClick={() => setFilter(cat)}
                className={`px-3.5 py-2 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  filter === cat
                    ? 'bg-[#38BDF8] text-[#04060B] font-semibold'
                    : 'bg-[#080E1C]/88 border border-white/10 text-[#A8B3C7] hover:text-white'
                }`}
              >
                {cat === 'All' ? `All Films (${allMovies.length})` : cat}
              </button>
            ))}
          </div>
        </header>

        {/* Full-Scale Cinematic Film Chapters (NOT a poster grid) */}
        <div className="space-y-16 sm:space-y-24">
          {filteredMovies.map((movie, idx) => {
            const isActive = movie.id === activeMovie?.id;
            const inWatchlist = watchlist.includes(movie.id);
            const isWatched = watched.includes(movie.id);
            const universe = UNIVERSE_BY_ID[movie.universeId];

            return (
              <section
                key={movie.id}
                data-movie-id={movie.id}
                ref={(el) => {
                  sectionRefs.current[movie.id] = el;
                }}
                className={`min-h-[62vh] flex items-center transition-opacity duration-500 ${
                  isActive ? 'opacity-100' : 'opacity-72'
                }`}
              >
                <div className="w-full rounded-2xl bg-[#070C18]/86 border border-white/12 p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                  {/* Editorial Narrative Column */}
                  <div className="lg:col-span-7 space-y-5">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#A8B3C7] font-mono-tabular">
                      <span style={{ color: movie.visualExperience.primaryHex }}>
                        {String(idx + 1).padStart(2, '0')} / {movie.releaseYear}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{universe?.designation ?? movie.continuityCategory}</span>
                      <span aria-hidden="true">·</span>
                      <span>{movie.phaseLabel}</span>
                    </div>

                    <h2 className="font-display text-3xl sm:text-5xl font-semibold text-white tracking-wide text-balance-safe">
                      {movie.title}
                    </h2>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:text-sm text-[#B8C4D8]">
                      <span>Directed by {movie.director}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-tabular">
                        {movie.runtimeMinutes ? `${movie.runtimeMinutes} min` : 'Runtime unverified'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{movie.audio.trackLabel}</span>
                    </div>

                    <p className="text-sm sm:text-base text-[#D5DDEB] leading-relaxed max-w-2xl">
                      {movie.storySummary}
                    </p>

                    <div className="pt-2 flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onClick={() => onOpenMovie(movie.id)}
                        className="h-11 px-6 rounded-lg bg-[#38BDF8] hover:bg-[#7DD3FC] text-[#04060B] font-semibold text-sm inline-flex items-center gap-2 transition-colors cursor-pointer"
                      >
                        <span>Enter Film Realm</span>
                        <ArrowRight className="w-4 h-4" aria-hidden="true" />
                      </button>

                      <button
                        type="button"
                        onClick={() => onToggleWatchlist(movie.id)}
                        className={`h-11 px-4 rounded-lg border text-xs sm:text-sm font-medium inline-flex items-center gap-2 transition-colors cursor-pointer ${
                          inWatchlist
                            ? 'bg-[#38BDF8]/18 border-[#38BDF8]/65 text-white'
                            : 'bg-white/5 border-white/12 text-[#D5DDEB] hover:text-white'
                        }`}
                      >
                        {inWatchlist ? (
                          <Check className="w-4 h-4 text-[#38BDF8]" />
                        ) : (
                          <Bookmark className="w-4 h-4" />
                        )}
                        <span>{inWatchlist ? 'In Watchlist' : 'Add to Watchlist'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onToggleWatched(movie.id)}
                        className={`h-11 px-4 rounded-lg border text-xs sm:text-sm font-medium inline-flex items-center gap-2 transition-colors cursor-pointer ${
                          isWatched
                            ? 'bg-[#E2B76E]/20 border-[#E2B76E]/70 text-[#E2B76E]'
                            : 'bg-white/5 border-white/12 text-[#D5DDEB] hover:text-white'
                        }`}
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>{isWatched ? 'Watched' : 'Mark Watched'}</span>
                      </button>
                    </div>
                  </div>

                  {/* Visual Focal Artwork & Atmospheric Preset Readout */}
                  <div className="lg:col-span-5 flex flex-col gap-3">
                    <div
                      className="relative aspect-[4/3] sm:aspect-[16/11] rounded-xl overflow-hidden border border-white/12 cursor-pointer"
                      onClick={() => onOpenMovie(movie.id)}
                    >
                      <ResilientPortrait
                        src={movie.featuredPortraitUrl}
                        alt={movie.title}
                        accentHex={movie.visualExperience.primaryHex}
                        fallbackTitle={movie.title}
                        className="w-full h-full"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#050811]/90 via-transparent to-transparent" />
                      <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between text-xs text-[#D5DDEB]">
                        <span className="font-mono-tabular">
                          Preset: {movie.visualExperience.environment}
                        </span>
                        <span className="font-mono-tabular text-[#A8B3C7]">
                          {movie.chronologyEra}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </section>
            );
          })}
        </div>
      </div>

      {/* Persistent Compact Bottom Film Chapter Scrubber */}
      {activeMovie && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-30 w-[min(920px,94vw)] rounded-xl bg-[#070C18]/94 border border-white/12 px-4 py-2.5 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="text-[11px] font-mono-tabular text-[#8B98B0]">
              Active Environment · {activeMovie.visualExperience.environment}
            </div>
            <div className="text-xs sm:text-sm font-semibold text-white truncate">
              {activeMovie.title} ({activeMovie.releaseYear})
            </div>
          </div>

          <div className="flex items-center gap-1 overflow-x-auto max-w-[58%] py-0.5">
            {filteredMovies.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => scrollToMovie(m.id)}
                title={`${m.title} (${m.releaseYear})`}
                className={`px-2 py-1 rounded text-[11px] font-mono-tabular whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  m.id === activeMovie.id
                    ? 'bg-[#38BDF8] text-[#04060B] font-semibold'
                    : 'text-[#8B98B0] hover:text-white hover:bg-white/8'
                }`}
              >
                {m.releaseYear}
              </button>
            ))}
          </div>
        </div>
      )}
    </main>
  );
}
