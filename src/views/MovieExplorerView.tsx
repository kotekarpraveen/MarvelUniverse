import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  ArrowRight,
  Bookmark,
  Check,
  CheckCircle2,
  Film,
  Layers,
  Music2,
  Play,
  Search,
  Sparkles,
  Volume2,
} from 'lucide-react';
import {
  CHARACTER_BY_ID,
  getMoviesByReleaseDate,
  UNIVERSE_BY_ID,
} from '../data';
import {
  REALM_VISUAL_PROFILES,
  resolveCharacterPortraitSrc,
  resolveMovieBackdropSrc,
} from '../data/visualAssetRegistry';
import { ResilientPortrait } from '../components/ui/ResilientPortrait';
import { MoviePosterFrame } from '../components/ui/MoviePosterFrame';
import { TrailerModal } from '../components/ui/TrailerModal';
import { AudioDirector } from '../engine/audio/AudioDirector';
import { portalVars } from '../utils/portalStyle';
import type { DecadeBucket, Movie, MovieType } from '../types/multiverse';

gsap.registerPlugin(ScrollTrigger);

interface MovieExplorerViewProps {
  watchlist: string[];
  watched: string[];
  audioEnabled: boolean;
  onActiveMovieChange: (movie: Movie) => void;
  onScrollProgress?: (progress01: number) => void;
  onOpenMovie: (movieId: string) => void;
  onOpenCharacter: (characterId: string) => void;
  onToggleWatchlist: (movieId: string) => void;
  onToggleWatched: (movieId: string) => void;
  onToggleAudio: () => void;
  onOpenWatchGuide?: () => void;
}

type PhaseFilterId =
  | 'all'
  | 'mcu-all'
  | 'Phase One'
  | 'Phase Two'
  | 'Phase Three'
  | 'Phase Four'
  | 'Phase Five'
  | 'Phase Six'
  | 'xmen'
  | 'raimi'
  | 'webb'
  | 'spiderverse'
  | 'ssu'
  | 'fox-ff'
  | 'independent';

const PHASE_FILTERS: { id: PhaseFilterId; label: string }[] = [
  { id: 'all', label: 'All Realms' },
  { id: 'mcu-all', label: 'MCU Phases 1–6' },
  { id: 'Phase One', label: 'Phase One' },
  { id: 'Phase Two', label: 'Phase Two' },
  { id: 'Phase Three', label: 'Phase Three' },
  { id: 'Phase Four', label: 'Phase Four' },
  { id: 'Phase Five', label: 'Phase Five' },
  { id: 'Phase Six', label: 'Phase Six' },
  { id: 'xmen', label: 'Fox X-Men' },
  { id: 'raimi', label: 'Raimi Spider-Man' },
  { id: 'webb', label: 'Amazing Spider-Man' },
  { id: 'fox-ff', label: 'Fox Fantastic Four' },
  { id: 'ssu', label: 'Sony Venom / SSU' },
  { id: 'spiderverse', label: 'Spider-Verse (Animated)' },
  { id: 'independent', label: 'Blade & Independent' },
];

const DECADE_FILTERS: ('all' | DecadeBucket)[] = ['all', '1990s', '2000s', '2010s', '2020s'];
const TYPE_FILTERS: { id: 'all' | MovieType; label: string }[] = [
  { id: 'all', label: 'All Formats' },
  { id: 'live-action', label: 'Live-Action' },
  { id: 'animated', label: 'Animated' },
];

const PHASE_GROUP_ORDER = [
  'Phase One',
  'Phase Two',
  'Phase Three',
  'Phase Four',
  'Phase Five',
  'Phase Six',
  'X-Men Original Trilogy',
  'Wolverine Solo · Earth-10005',
  'X-Men Prequel & Reset Era',
  'Revised Earth-10005 · 1983',
  'Revised Earth-10005 · 1992',
  'X-Men Revised Timeline',
  'X-Men Future Elegy',
  'Earth-10005 Spin-Off',
  'Raimi Trilogy (Earth-96283)',
  'Webb Duology (Earth-120703)',
  'Animated Spider-Verse (Earth-1610B)',
  'SSU · Earth-688',
  'SSU · 2003 Timeline',
  'Fox Fantastic Four · Earth-121698',
  '2015 Reboot · Earth-15866',
  'New Line Gothic Continuity (Earth-26320)',
  'Blade Trilogy · Earth-26320',
  'Standalone Adaptation · Earth-701306',
  'Standalone Adaptation · Earth-400083',
  'Standalone Adaptation · Earth-58732',
  'Standalone Adaptation · Earth-121347',
  'Animated Adaptation · Earth-14123',
];

function matchesPhaseFilter(movie: Movie, filter: PhaseFilterId): boolean {
  if (filter === 'all') return true;
  if (filter === 'mcu-all') {
    return movie.continuityCategory === 'Marvel Cinematic Universe';
  }
  if (filter === 'xmen') {
    return movie.continuityCategory === 'X-Men Film Continuity';
  }
  if (filter === 'raimi') {
    return ['spider-man-2002', 'spider-man-2-2004', 'spider-man-3-2007'].includes(movie.id);
  }
  if (filter === 'webb') {
    return ['the-amazing-spider-man-2012', 'the-amazing-spider-man-2-2014'].includes(movie.id);
  }
  if (filter === 'spiderverse') {
    return [
      'spider-man-into-the-spider-verse-2018',
      'spider-man-across-the-spider-verse-2023',
    ].includes(movie.id);
  }
  if (filter === 'ssu') {
    return movie.continuityCategory === 'Sony Spider-Man Universe';
  }
  if (filter === 'fox-ff') {
    return [
      'fantastic-four-2005',
      'fantastic-four-rise-of-the-silver-surfer-2007',
      'fantastic-four-2015',
    ].includes(movie.id);
  }
  if (filter === 'independent') {
    return movie.continuityCategory === 'Other Marvel Film Continuities';
  }
  return movie.phaseLabel === filter;
}

export function MovieExplorerView({
  watchlist,
  watched,
  audioEnabled,
  onActiveMovieChange,
  onScrollProgress,
  onOpenMovie,
  onOpenCharacter,
  onToggleWatchlist,
  onToggleWatched,
  onToggleAudio,
  onOpenWatchGuide,
}: MovieExplorerViewProps) {
  const [filter, setFilter] = useState<PhaseFilterId>('all');
  const [decadeFilter, setDecadeFilter] = useState<'all' | DecadeBucket>('all');
  const [typeFilter, setTypeFilter] = useState<'all' | MovieType>('all');
  const [viewMode, setViewMode] = useState<'cinematic' | 'directory'>('cinematic');
  const [query, setQuery] = useState('');
  const allMovies = useMemo(() => getMoviesByReleaseDate(), []);

  const filteredMovies = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allMovies.filter((m) => {
      if (!matchesPhaseFilter(m, filter)) return false;
      if (decadeFilter !== 'all' && m.decade !== decadeFilter) return false;
      if (typeFilter !== 'all' && m.movieType !== typeFilter) return false;
      if (!q) return true;
      const charNames = m.mainCharacterIds
        .map((id) => CHARACTER_BY_ID[id]?.name ?? '')
        .join(' ')
        .toLowerCase();
      return (
        m.title.toLowerCase().includes(q) ||
        m.director.toLowerCase().includes(q) ||
        m.phaseLabel.toLowerCase().includes(q) ||
        m.continuityCategory.toLowerCase().includes(q) ||
        String(m.releaseYear).includes(q) ||
        charNames.includes(q)
      );
    });
  }, [allMovies, filter, decadeFilter, typeFilter, query]);

  const groupedByPhase = useMemo(() => {
    const groups = new Map<string, Movie[]>();
    for (const movie of filteredMovies) {
      const key = movie.phaseLabel;
      const list = groups.get(key) ?? [];
      list.push(movie);
      groups.set(key, list);
    }
    return Array.from(groups.entries()).sort((a, b) => {
      const idxA = PHASE_GROUP_ORDER.indexOf(a[0]);
      const idxB = PHASE_GROUP_ORDER.indexOf(b[0]);
      if (idxA !== -1 && idxB !== -1) return idxA - idxB;
      if (idxA !== -1) return -1;
      if (idxB !== -1) return 1;
      return a[0].localeCompare(b[0]);
    });
  }, [filteredMovies]);

  const [activeMovieId, setActiveMovieId] = useState<string>(
    filteredMovies[0]?.id ?? allMovies[0].id,
  );
  const [trailerMovie, setTrailerMovie] = useState<Movie | null>(null);
  const showcaseRootRef = useRef<HTMLDivElement | null>(null);
  const sectionRefs = useRef<Record<string, HTMLElement | null>>({});

  useEffect(() => {
    if (filteredMovies.length > 0 && !filteredMovies.some((m) => m.id === activeMovieId)) {
      setActiveMovieId(filteredMovies[0].id);
    }
  }, [filteredMovies, activeMovieId]);

  // GSAP ScrollTrigger-driven smooth 3D camera dolly & movie-to-movie environment transitions (no forced scroll snapping)
  useEffect(() => {
    const rootEl = showcaseRootRef.current;
    if (!rootEl) return;

    const ctx = gsap.context(() => {
      if (onScrollProgress) {
        ScrollTrigger.create({
          trigger: rootEl,
          start: 'top top',
          end: 'bottom bottom',
          scrub: 0.65,
          onUpdate: (self) => {
            onScrollProgress(self.progress);
          },
        });
      }

      if (viewMode === 'cinematic') {
        filteredMovies.forEach((m) => {
          const el = sectionRefs.current[m.id];
          if (!el) return;
          ScrollTrigger.create({
            trigger: el,
            start: 'top 56%',
            end: 'bottom 44%',
            onEnter: () => setActiveMovieId(m.id),
            onEnterBack: () => setActiveMovieId(m.id),
          });
        });
      }
    }, rootEl);

    ScrollTrigger.refresh();

    return () => {
      ctx.revert();
      onScrollProgress?.(0);
    };
  }, [filteredMovies, viewMode, onScrollProgress]);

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
      <div ref={showcaseRootRef} className="mx-auto max-w-[1380px]">
        {/* Editorial Intro & Multi-Axis Discovery Controls */}
        <header className="pt-4 pb-8 space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div className="space-y-1.5">
              <p className="text-xs tracking-[0.22em] uppercase text-[#38BDF8]">
                Complete Multiverse Filmography · {allMovies.length} Theatrical Films Across All Continuities
              </p>
              <h1 className="font-display text-3xl sm:text-5xl font-semibold text-white tracking-wide">
                Cinematic Movie Showcase
              </h1>
              <p className="text-sm text-[#A8B3C7] max-w-2xl">
                Browse all {allMovies.length} theatrical releases grouped strictly by studio continuity—never merging MCU canon with Fox X-Men, Raimi Spider-Man, Amazing Spider-Man, Fox Fantastic Four, or Sony Venom.
                {onOpenWatchGuide && (
                  <>
                    {' '}
                    <button
                      type="button"
                      onClick={onOpenWatchGuide}
                      className="text-[#38BDF8] hover:text-[#7DD3FC] font-medium underline underline-offset-2 cursor-pointer"
                    >
                      New to Marvel? Open the Start Here Watch Guide →
                    </button>
                  </>
                )}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {!audioEnabled && (
                <button
                  type="button"
                  onClick={onToggleAudio}
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#080E1C]/92 border border-[#E2B76E]/55 text-xs font-medium text-[#FDE68A] hover:bg-[#E2B76E]/15 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Volume2 className="w-4 h-4 text-[#E2B76E]" aria-hidden="true" />
                  <span>Enable Cinematic Audio</span>
                </button>
              )}

              <div className="inline-flex items-center p-1 rounded-lg bg-[#080E1C]/92 border border-white/10">
                <button
                  type="button"
                  onClick={() => setViewMode('cinematic')}
                  className={`px-3 py-1.5 rounded text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                    viewMode === 'cinematic'
                      ? 'bg-[#38BDF8] text-[#04060B] font-semibold'
                      : 'text-[#A8B3C7] hover:text-white'
                  }`}
                >
                  <Film className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Cinematic Showcase</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('directory')}
                  className={`px-3 py-1.5 rounded text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                    viewMode === 'directory'
                      ? 'bg-[#38BDF8] text-[#04060B] font-semibold'
                      : 'text-[#A8B3C7] hover:text-white'
                  }`}
                >
                  <Layers className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Phase Directory</span>
                </button>
              </div>
            </div>
          </div>

          {/* Primary Continuity & MCU Phase Filter Strip */}
          <div className="space-y-2.5">
            <div
              className="flex items-center gap-1.5 overflow-x-auto pb-1"
              role="tablist"
              aria-label="Filter movies by continuity or MCU phase"
            >
              {PHASE_FILTERS.map((tab) => {
                const count = allMovies.filter((m) => matchesPhaseFilter(m, tab.id)).length;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={filter === tab.id}
                    onClick={() => setFilter(tab.id)}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      filter === tab.id
                        ? 'bg-[#38BDF8] text-[#04060B] font-semibold'
                        : 'bg-[#080E1C]/88 border border-white/10 text-[#A8B3C7] hover:text-white'
                    }`}
                  >
                    {tab.label} ({count})
                  </button>
                );
              })}
            </div>

            {/* Secondary Decade, Format & Instant Search Bar */}
            <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#080E1C]/88 border border-white/10">
                  {DECADE_FILTERS.map((dec) => (
                    <button
                      key={dec}
                      type="button"
                      onClick={() => setDecadeFilter(dec)}
                      className={`px-2.5 py-1 rounded text-[11px] font-mono-tabular transition-colors cursor-pointer ${
                        decadeFilter === dec
                          ? 'bg-white text-[#04060B] font-semibold'
                          : 'text-[#A8B3C7] hover:text-white'
                      }`}
                    >
                      {dec === 'all' ? 'All Eras' : dec}
                    </button>
                  ))}
                </div>

                <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#080E1C]/88 border border-white/10">
                  {TYPE_FILTERS.map((tf) => (
                    <button
                      key={tf.id}
                      type="button"
                      onClick={() => setTypeFilter(tf.id)}
                      className={`px-2.5 py-1 rounded text-[11px] font-medium transition-colors cursor-pointer ${
                        typeFilter === tf.id
                          ? 'bg-[#E2B76E] text-[#04060B] font-semibold'
                          : 'text-[#A8B3C7] hover:text-white'
                      }`}
                    >
                      {tf.label}
                    </button>
                  ))}
                </div>

                <span className="text-xs font-mono-tabular text-[#8B98B0] ml-1">
                  Showing {filteredMovies.length} of {allMovies.length}
                </span>
              </div>

              <div className="relative w-full md:w-72 shrink-0">
                <Search
                  className="w-4 h-4 text-[#8B98B0] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search film, hero, director, year..."
                  aria-label="Filter movies"
                  className="w-full h-9 pl-9 pr-3 rounded-lg bg-[#080E1C]/92 border border-white/12 text-xs text-white placeholder:text-[#8B98B0] focus:outline-none focus:border-[#38BDF8]"
                />
              </div>
            </div>
          </div>
        </header>

        {filteredMovies.length === 0 ? (
          <div className="rounded-2xl bg-[#070C18]/90 border border-white/10 p-10 text-center space-y-3">
            <p className="text-sm text-[#D5DDEB]">
              No theatrical films match your current filter combination.
            </p>
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setFilter('all');
                setDecadeFilter('all');
                setTypeFilter('all');
              }}
              className="px-4 py-2 rounded-lg bg-[#38BDF8] text-[#04060B] text-xs font-semibold cursor-pointer"
            >
              Reset All Filters ({allMovies.length} Films)
            </button>
          </div>
        ) : viewMode === 'cinematic' ? (
          /* ================================================================
             CINEMATIC SHOWCASE MODE — Full-Width 16:9 Backdrop Chapters +
             Layered Character Portraits + Live 3D Dimensional Gateway Sync
             ================================================================ */
          <div className="space-y-12 sm:space-y-16">
            {filteredMovies.map((movie, idx) => {
              const isActive = movie.id === activeMovie?.id;
              const inWatchlist = watchlist.includes(movie.id);
              const isWatched = watched.includes(movie.id);
              const universe = UNIVERSE_BY_ID[movie.universeId];
              const featuredChars = movie.mainCharacterIds
                .slice(0, 4)
                .map((cid) => CHARACTER_BY_ID[cid])
                .filter(Boolean);

              return (
                <section
                  key={movie.id}
                  data-movie-id={movie.id}
                  ref={(el) => {
                    sectionRefs.current[movie.id] = el;
                  }}
                  onMouseEnter={() => setActiveMovieId(movie.id)}
                  style={{ contentVisibility: 'auto', containIntrinsicSize: 'auto 520px' }}
                  className={`relative rounded-2xl overflow-hidden border transition-all duration-500 ${
                    isActive
                      ? 'border-white/25 opacity-100'
                      : 'border-white/10 opacity-85 hover:opacity-100'
                  }`}
                >
                  {/* Full-Bleed Widescreen 16:9 Atmospheric Backdrop */}
                  <div className="absolute inset-0">
                    <ResilientPortrait
                      src={resolveMovieBackdropSrc(movie)}
                      alt={`${movie.title} cinematic environment`}
                      accentHex={movie.visualExperience.primaryHex}
                      fallbackTitle={movie.title}
                      className="w-full h-full object-cover"
                    />
                    <div
                      className="absolute inset-0"
                      style={{
                        background:
                          'linear-gradient(95deg, rgba(4,7,15,0.96) 0%, rgba(5,9,20,0.86) 52%, rgba(5,9,20,0.52) 100%)',
                      }}
                    />
                    <div
                      className="absolute inset-0 pointer-events-none"
                      style={{
                        background: `radial-gradient(circle at 82% 28%, ${movie.visualExperience.primaryHex}28, transparent 58%)`,
                      }}
                    />
                  </div>

                  {/* Showcase Content Stage */}
                  <div className="relative z-10 p-6 sm:p-10 lg:p-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-end min-h-[420px] sm:min-h-[470px]">
                    {/* Left 7 Cols: Animated Title Reveal & Verified Story Details */}
                    <motion.div
                      initial={{ opacity: 0, y: 18 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, amount: 0.25 }}
                      transition={{ duration: 0.45, ease: 'easeOut' }}
                      className="lg:col-span-7 space-y-4"
                    >
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-mono-tabular text-[#B8C4D8]">
                        <span style={{ color: movie.visualExperience.primaryHex }}>
                          {String(idx + 1).padStart(2, '0')} / {movie.releaseYear}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{movie.continuityCategory}</span>
                        <span aria-hidden="true">·</span>
                        <span>{movie.phaseLabel}</span>
                        {movie.movieType === 'animated' && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-[#E2B76E]">Animated Feature</span>
                          </>
                        )}
                      </div>

                      {movie.isMilestone && movie.milestoneLabel && (
                        <div className="inline-flex items-center gap-1.5 text-xs text-[#E2B76E] font-medium">
                          <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          <span>Milestone · {movie.milestoneLabel}</span>
                        </div>
                      )}

                      <h2 className="font-display text-3xl sm:text-5xl font-semibold text-white tracking-wide text-balance-safe">
                        {movie.title}
                      </h2>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:text-sm text-[#C1CCDF]">
                        <span>Dir. {movie.director}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-tabular">{movie.releaseDate}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-tabular">
                          {movie.runtimeMinutes
                            ? `${movie.runtimeMinutes} min`
                            : 'Runtime unverified'}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1 text-[#9AA8C0]">
                          <Music2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{movie.audio.trackLabel}</span>
                        </span>
                      </div>

                      <p className="text-sm sm:text-base text-[#E2E8F5] leading-relaxed max-w-2xl">
                        {movie.storySummary}
                      </p>

                      <div className="text-xs text-[#9AA8C0] font-mono-tabular flex flex-wrap items-center gap-x-2 gap-y-1">
                        <span>{universe?.designation ?? movie.continuityCategory}</span>
                        <span aria-hidden="true">·</span>
                        <span>
                          Realm: {REALM_VISUAL_PROFILES[movie.visualExperience.realm]?.label ?? movie.visualExperience.environment}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>Chronology: {movie.chronologyEra}</span>
                      </div>

                      <div className="pt-2 flex flex-wrap items-center gap-3">
                        <button
                          type="button"
                          onClick={() => onOpenMovie(movie.id)}
                          className="h-11 px-6 rounded-lg bg-[#38BDF8] hover:bg-[#7DD3FC] text-[#04060B] font-semibold text-sm inline-flex items-center gap-2 transition-colors cursor-pointer"
                        >
                          <span>Enter Film Realm</span>
                          <ArrowRight className="w-4 h-4" aria-hidden="true" />
                        </button>

                        {movie.trailerVerificationStatus === 'verified-official' &&
                        movie.officialTrailerUrl ? (
                          <button
                            type="button"
                            onClick={() => setTrailerMovie(movie)}
                            className="h-11 px-4 rounded-lg border border-[#E2B76E]/55 bg-[#E2B76E]/12 hover:bg-[#E2B76E]/22 text-[#F8E7C2] text-xs sm:text-sm font-medium inline-flex items-center gap-2 transition-colors cursor-pointer"
                          >
                            <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                            <span>Official Trailer</span>
                          </button>
                        ) : (
                          <span className="h-11 px-3.5 rounded-lg border border-white/10 bg-[#070C18]/75 text-xs text-[#8B98B0] inline-flex items-center">
                            Trailer unavailable
                          </span>
                        )}

                        <button
                          type="button"
                          onClick={() => onToggleWatchlist(movie.id)}
                          className={`h-11 px-4 rounded-lg border text-xs sm:text-sm font-medium inline-flex items-center gap-2 transition-colors cursor-pointer ${
                            inWatchlist
                              ? 'bg-[#38BDF8]/18 border-[#38BDF8]/65 text-white'
                              : 'bg-[#070C18]/80 border-white/14 text-[#D5DDEB] hover:text-white'
                          }`}
                        >
                          {inWatchlist ? (
                            <Check className="w-4 h-4 text-[#38BDF8]" />
                          ) : (
                            <Bookmark className="w-4 h-4" />
                          )}
                          <span>{inWatchlist ? 'In Watchlist' : 'Watchlist'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => onToggleWatched(movie.id)}
                          className={`h-11 px-4 rounded-lg border text-xs sm:text-sm font-medium inline-flex items-center gap-2 transition-colors cursor-pointer ${
                            isWatched
                              ? 'bg-[#E2B76E]/20 border-[#E2B76E]/70 text-[#E2B76E]'
                              : 'bg-[#070C18]/80 border-white/14 text-[#D5DDEB] hover:text-white'
                          }`}
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          <span>{isWatched ? 'Watched' : 'Mark Watched'}</span>
                        </button>
                      </div>
                    </motion.div>

                    {/* Right 5 Cols: Authentic 2:3 Theatrical Poster Frame + Interactive Character Portraits */}
                    <div className="lg:col-span-5 flex flex-col items-start lg:items-end justify-end gap-4">
                      <div className="w-full max-w-[400px] flex items-end gap-3.5">
                        {/* True 2:3 Portrait Movie Poster */}
                        <button
                          type="button"
                          onClick={() => onOpenMovie(movie.id)}
                          className="group w-36 sm:w-44 shrink-0 cursor-pointer text-left transition-transform duration-300 hover:-translate-y-1"
                          aria-label={`Open ${movie.title} (${movie.releaseYear})`}
                        >
                          <MoviePosterFrame
                            movie={movie}
                            size="md"
                            priority={idx < 2}
                          />
                        </button>

                        {/* Layered Character Portrait Stack */}
                        {featuredChars.length > 0 && (
                          <div className="flex-1 space-y-2 min-w-0">
                            <div className="text-[11px] uppercase tracking-[0.18em] text-[#A8B3C7]">
                              Featured Heroes
                            </div>
                            <div className="space-y-1.5">
                              {featuredChars.map((char) => (
                                <button
                                  key={char.id}
                                  type="button"
                                  onClick={() => onOpenCharacter(char.id)}
                                  style={portalVars(char.accentHex, char.secondaryHex)}
                                  className="portal-realm-card group w-full p-1.5 pr-3 rounded-lg bg-[#060B16]/88 hover:bg-[#0B1528] border border-white/12 flex items-center gap-2.5 text-left cursor-pointer"
                                >
                                  <ResilientPortrait
                                    src={resolveCharacterPortraitSrc(char, 'w185')}
                                    alt={char.imageAlt || char.name}
                                    accentHex={char.accentHex}
                                    fallbackTitle={char.name}
                                    imgClassName="portal-portrait-img w-full h-full object-cover object-[50%_18%]"
                                    className="w-9 h-9 rounded-md shrink-0"
                                  />
                                  <div className="min-w-0">
                                    <div className="text-xs font-semibold text-white truncate">
                                      {char.name}
                                    </div>
                                    <div className="text-[10px] text-[#9AA8C0] truncate">
                                      {char.alias}
                                    </div>
                                  </div>
                                </button>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </section>
              );
            })}
          </div>
        ) : (
          /* ================================================================
             PHASE & CONTINUITY DIRECTORY — Scannable Multi-Continuity Index
             ================================================================ */
          <div className="space-y-12">
            {groupedByPhase.map(([phaseName, phaseMovies]) => {
              const watchedInPhase = phaseMovies.filter((m) =>
                watched.includes(m.id),
              ).length;
              const yearRange =
                phaseMovies.length > 1
                  ? `${phaseMovies[0].releaseYear} – ${phaseMovies[phaseMovies.length - 1].releaseYear}`
                  : String(phaseMovies[0].releaseYear);

              return (
                <section key={phaseName} className="space-y-4">
                  <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-white/10 pb-3">
                    <div className="flex flex-wrap items-baseline gap-3">
                      <h2 className="font-display text-2xl sm:text-3xl font-semibold text-white tracking-wide">
                        {phaseName}
                      </h2>
                      <span className="text-xs font-mono-tabular text-[#38BDF8]">
                        {phaseMovies.length} {phaseMovies.length === 1 ? 'Film' : 'Films'} · {yearRange}
                      </span>
                    </div>
                    <span className="text-xs font-mono-tabular text-[#8B98B0]">
                      {watchedInPhase}/{phaseMovies.length} Watched · {phaseMovies[0].continuityCategory}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                    {phaseMovies.map((movie) => {
                      const inWatchlist = watchlist.includes(movie.id);
                      const isWatched = watched.includes(movie.id);
                      const featuredChars = movie.mainCharacterIds
                        .slice(0, 4)
                        .map((cid) => CHARACTER_BY_ID[cid]?.name)
                        .filter(Boolean);

                      return (
                        <article
                          key={movie.id}
                          onMouseEnter={() => setActiveMovieId(movie.id)}
                          onPointerEnter={(e) => {
                            if (e.pointerType !== 'touch') {
                              AudioDirector.startMoviePreview(movie.id, 'hover');
                            }
                          }}
                          onPointerLeave={(e) => {
                            if (e.pointerType !== 'touch') {
                              AudioDirector.stopMoviePreview(movie.id);
                            }
                          }}
                          style={portalVars(
                            movie.visualExperience.primaryHex,
                            movie.visualExperience.accentHex,
                          )}
                          className="portal-realm-card group rounded-xl bg-[#070C18]/92 border border-white/10 flex flex-col justify-between"
                        >
                          <div>
                            <div
                              onClick={() => onOpenMovie(movie.id)}
                              className="relative h-44 w-full cursor-pointer overflow-hidden"
                            >
                              <ResilientPortrait
                                src={resolveMovieBackdropSrc(movie, 'w780')}
                                alt={movie.title}
                                accentHex={movie.visualExperience.primaryHex}
                                fallbackTitle={movie.title}
                                className="w-full h-full transition-transform duration-500 group-hover:scale-105"
                              />
                              <div className="absolute inset-0 bg-gradient-to-t from-[#070C18] via-[#070C18]/35 to-transparent" />
                              <div className="absolute bottom-2.5 left-4 right-4 flex items-center justify-between text-[11px] font-mono-tabular text-[#D5DDEB]">
                                <span style={{ color: movie.visualExperience.primaryHex }}>
                                  {movie.releaseDate}
                                </span>
                                <span>
                                  {movie.runtimeMinutes
                                    ? `${movie.runtimeMinutes} min`
                                    : 'Runtime unverified'}
                                </span>
                              </div>
                            </div>

                            <div className="p-4 sm:p-5 flex gap-3.5 items-start">
                              <button
                                type="button"
                                onClick={() => onOpenMovie(movie.id)}
                                className="w-20 shrink-0 -mt-12 relative z-10 cursor-pointer"
                                aria-label={`Inspect ${movie.title} poster`}
                              >
                                <MoviePosterFrame
                                  movie={movie}
                                  size="xs"
                                  showLicenseFooter={false}
                                  hoverManagedByParent
                                />
                              </button>
                              <div className="min-w-0 flex-1 space-y-2">
                                <button
                                  type="button"
                                  onClick={() => onOpenMovie(movie.id)}
                                  className="text-left block w-full cursor-pointer"
                                >
                                  <h3 className="font-display text-lg font-semibold text-white group-hover:text-[#38BDF8] transition-colors">
                                    {movie.title}
                                  </h3>
                                </button>

                                <div className="text-xs text-[#9AA8C0]">
                                  Dir. {movie.director} · {movie.chronologyEra}
                                </div>

                              <p className="text-xs text-[#C1CCDF] leading-relaxed line-clamp-2">
                                {movie.storySummary}
                              </p>

                              {featuredChars.length > 0 && (
                                <div className="text-[11px] text-[#8B98B0] pt-1">
                                  <span className="text-[#A8B3C7]">Featuring: </span>
                                  {featuredChars.join(' · ')}
                                  {movie.mainCharacterIds.length > 4
                                    ? ` +${movie.mainCharacterIds.length - 4} more`
                                    : ''}
                                </div>
                              )}
                              </div>
                            </div>
                          </div>

                          <div className="px-4 sm:px-5 pb-4 pt-2 border-t border-white/6 flex items-center justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => onOpenMovie(movie.id)}
                              className="text-xs font-semibold text-[#38BDF8] hover:text-white inline-flex items-center gap-1 cursor-pointer transition-colors"
                            >
                              <span>Inspect Film</span>
                              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>

                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => onToggleWatchlist(movie.id)}
                                aria-label={inWatchlist ? 'Remove from watchlist' : 'Add to watchlist'}
                                className={`h-8 px-2.5 rounded-md border text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer transition-colors ${
                                  inWatchlist
                                    ? 'bg-[#38BDF8]/18 border-[#38BDF8]/65 text-white'
                                    : 'bg-white/5 border-white/10 text-[#A8B3C7] hover:text-white'
                                }`}
                              >
                                {inWatchlist ? (
                                  <Check className="w-3 h-3 text-[#38BDF8]" />
                                ) : (
                                  <Bookmark className="w-3 h-3" />
                                )}
                                <span>{inWatchlist ? 'Saved' : 'Save'}</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => onToggleWatched(movie.id)}
                                aria-label={isWatched ? 'Unmark watched' : 'Mark watched'}
                                className={`h-8 px-2.5 rounded-md border text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer transition-colors ${
                                  isWatched
                                    ? 'bg-[#E2B76E]/20 border-[#E2B76E]/70 text-[#E2B76E]'
                                    : 'bg-white/5 border-white/10 text-[#A8B3C7] hover:text-white'
                                }`}
                              >
                                <CheckCircle2 className="w-3 h-3" />
                                <span>{isWatched ? 'Watched' : 'Watch'}</span>
                              </button>
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </section>
              );
            })}
          </div>
        )}
      </div>

      {/* Persistent Compact Bottom Film Chapter Scrubber in Cinematic Showcase Mode */}
      {viewMode === 'cinematic' && activeMovie && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-30 w-[min(980px,94vw)] rounded-xl bg-[#070C18]/94 border border-white/12 px-4 py-2.5 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="text-[11px] font-mono-tabular text-[#8B98B0] truncate">
              {activeMovie.phaseLabel} · {activeMovie.audio.trackLabel}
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
      {/* Verified Official YouTube Trailer Modal */}
      <TrailerModal movie={trailerMovie} onClose={() => setTrailerMovie(null)} />
    </main>
  );
}
