import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Columns,
  GitBranch,
  History,
  Layers,
  Rows,
  Sparkles,
  Tv,
  User,
} from 'lucide-react';
import {
  CHARACTER_BY_ID,
  CHARACTERS,
  getMcuChronologyEntries,
  getMoviesByReleaseDate,
  MOVIE_BY_ID,
  SAGAS,
  SERIES,
  UNIVERSE_BY_ID,
  UNIVERSES,
} from '../data';
import {
  getLicenseStatusLabel,
  resolveMovieBackdropSrc,
} from '../data/visualAssetRegistry';
import { ResilientPortrait } from '../components/ui/ResilientPortrait';
import { MoviePosterFrame } from '../components/ui/MoviePosterFrame';
import type {
  DecadeBucket,
  EnvironmentPresetId,
  Movie,
  MovieType,
  TimelineMode,
} from '../types/multiverse';

interface TimelineExplorerViewProps {
  mode: TimelineMode;
  initialCharacterId?: string;
  watchedMovieIds: string[];
  onChangeMode: (mode: TimelineMode) => void;
  onShiftEnvironment: (preset: EnvironmentPresetId) => void;
  onFocusTimelineBranch?: (branchIndex: number, preset: EnvironmentPresetId) => void;
  onOpenMovie: (movieId: string) => void;
  onOpenUniverse: (universeId: string) => void;
  onOpenCharacter: (characterId: string) => void;
}

const MODE_BEGINNER_GUIDES: Record<TimelineMode, { title: string; guide: string }> = {
  release: {
    title: 'How to Read Release Order',
    guide:
      'Lists every Marvel theatrical film in the exact calendar order audiences saw them in cinemas. Best for first-time viewers who want to watch surprises unfold as originally intended, while keeping separate studio continuities clearly labeled.',
  },
  chronology: {
    title: 'How to Read In-Universe MCU Chronology',
    guide:
      'Orders only official Marvel Cinematic Universe (Earth-199999) stories by when events happen inside the story—starting in the 1940s with Captain America. Fox X-Men, Sony Spider-Man, and standalone films are intentionally kept separate so canon is never blurred.',
  },
  character: {
    title: 'How to Read Character Journeys',
    guide:
      'Pick any hero, anti-hero, or cosmic figure to follow their screen evolution from first appearance through major turning points, plus any alternate-universe variants across other continuities.',
  },
  multiverse: {
    title: 'How to Read Multiverse Branches',
    guide:
      'Visualizes Marvel cinema as six independent film realities—not one timeline—and highlights the specific crossover events (such as No Way Home or Deadpool & Wolverine) that briefly bridged separate studio worlds. Click any branch node to shift the 3D camera into that reality.',
  },
  saga: {
    title: 'How to Read Sagas & Phases',
    guide:
      'Groups films into overarching multi-year story arcs—like the Infinity Saga and Multiverse Saga—alongside self-contained studio sagas so you can track your personal viewing progress phase by phase.',
  },
};

const MODE_TABS: {
  id: TimelineMode;
  label: string;
  shortDesc: string;
  icon: typeof History;
}[] = [
  {
    id: 'release',
    label: 'Release Timeline',
    shortDesc: 'Complete Marvel theatrical history grouped by year with continuity, decade, and format filters',
    icon: Sparkles,
  },
  {
    id: 'chronology',
    label: 'MCU Chronology',
    shortDesc: 'Strict in-universe MCU story order across Phases 1–6 with optional Disney+ series toggle',
    icon: History,
  },
  {
    id: 'multiverse',
    label: 'Multiverse Timeline',
    shortDesc: 'Six separate film continuities branching with explicit multiverse crossover bridges',
    icon: GitBranch,
  },
  {
    id: 'character',
    label: 'Character Timeline',
    shortDesc: 'First appearances, major milestones, variants, and filmography across all 24 figures',
    icon: User,
  },
  {
    id: 'saga',
    label: 'Saga Timeline',
    shortDesc: 'Seven interconnected sagas and film continuities with phase-by-phase viewing progress',
    icon: Layers,
  },
];

const DECADE_OPTIONS: ('all' | DecadeBucket)[] = ['all', '1990s', '2000s', '2010s', '2020s'];
const TYPE_OPTIONS: { id: 'all' | MovieType; label: string }[] = [
  { id: 'all', label: 'All Formats' },
  { id: 'live-action', label: 'Live-Action' },
  { id: 'animated', label: 'Animated' },
];

export function TimelineExplorerView({
  mode,
  initialCharacterId,
  watchedMovieIds,
  onChangeMode,
  onShiftEnvironment,
  onFocusTimelineBranch,
  onOpenMovie,
  onOpenUniverse,
  onOpenCharacter,
}: TimelineExplorerViewProps) {
  const releaseMovies = useMemo(() => getMoviesByReleaseDate(), []);

  // Mode A state: Complete Release Timeline filters & orientation
  const [releaseOrientation, setReleaseOrientation] = useState<'vertical' | 'horizontal'>(
    'vertical',
  );
  const [releaseContinuityFilter, setReleaseContinuityFilter] = useState<string>('all');
  const [releaseDecadeFilter, setReleaseDecadeFilter] = useState<'all' | DecadeBucket>('all');
  const [releaseTypeFilter, setReleaseTypeFilter] = useState<'all' | MovieType>('all');

  const releaseContinuityOptions = useMemo(
    () => [
      { id: 'all', label: `All Realms (${releaseMovies.length})` },
      {
        id: 'mcu',
        label: `MCU Phases 1–6 (${releaseMovies.filter((m) => m.continuityCategory === 'Marvel Cinematic Universe').length})`,
      },
      {
        id: 'xmen',
        label: `Fox X-Men & Wolverine (${releaseMovies.filter((m) => m.continuityCategory === 'X-Men Film Continuity').length})`,
      },
      {
        id: 'spider',
        label: `Spider-Man & Spider-Verse (${releaseMovies.filter((m) => m.continuityCategory === 'Spider-Man Film Continuities').length})`,
      },
      {
        id: 'ssu',
        label: `Sony SSU (${releaseMovies.filter((m) => m.continuityCategory === 'Sony Spider-Man Universe').length})`,
      },
      {
        id: 'ff',
        label: `Fantastic Four (${releaseMovies.filter((m) => m.continuityCategory === 'Alternate Realities & Crossovers' || m.id === 'fantastic-four-first-steps-2025').length})`,
      },
      {
        id: 'independent',
        label: `Blade & Independent (${releaseMovies.filter((m) => m.continuityCategory === 'Other Marvel Film Continuities').length})`,
      },
    ],
    [releaseMovies],
  );

  const visibleReleaseMovies = useMemo(() => {
    return releaseMovies.filter((m) => {
      if (releaseContinuityFilter === 'mcu' && m.continuityCategory !== 'Marvel Cinematic Universe') {
        return false;
      }
      if (releaseContinuityFilter === 'xmen' && m.continuityCategory !== 'X-Men Film Continuity') {
        return false;
      }
      if (
        releaseContinuityFilter === 'spider' &&
        m.continuityCategory !== 'Spider-Man Film Continuities'
      ) {
        return false;
      }
      if (releaseContinuityFilter === 'ssu' && m.continuityCategory !== 'Sony Spider-Man Universe') {
        return false;
      }
      if (
        releaseContinuityFilter === 'ff' &&
        m.continuityCategory !== 'Alternate Realities & Crossovers' &&
        m.id !== 'fantastic-four-first-steps-2025'
      ) {
        return false;
      }
      if (
        releaseContinuityFilter === 'independent' &&
        m.continuityCategory !== 'Other Marvel Film Continuities'
      ) {
        return false;
      }
      if (releaseDecadeFilter !== 'all' && m.decade !== releaseDecadeFilter) return false;
      if (releaseTypeFilter !== 'all' && m.movieType !== releaseTypeFilter) return false;
      return true;
    });
  }, [releaseMovies, releaseContinuityFilter, releaseDecadeFilter, releaseTypeFilter]);

  const releaseMoviesByYear = useMemo(() => {
    const map = new Map<number, Movie[]>();
    for (const m of visibleReleaseMovies) {
      const list = map.get(m.releaseYear) ?? [];
      list.push(m);
      map.set(m.releaseYear, list);
    }
    return Array.from(map.entries()).sort((a, b) => a[0] - b[0]);
  }, [visibleReleaseMovies]);

  // Mode B state: MCU Chronological Timeline with opt-in Disney+ Series toggle
  const [includeDisneySeries, setIncludeDisneySeries] = useState(false);
  const mcuChronoEntries = useMemo(
    () => getMcuChronologyEntries(includeDisneySeries),
    [includeDisneySeries],
  );
  const [chronoIndex, setChronoIndex] = useState(0);

  useEffect(() => {
    if (chronoIndex >= mcuChronoEntries.length) {
      setChronoIndex(Math.max(0, mcuChronoEntries.length - 1));
    }
  }, [chronoIndex, mcuChronoEntries.length]);

  const currentChronoEntry = mcuChronoEntries[chronoIndex] ?? mcuChronoEntries[0];

  // Mode C state: Character Timeline selected hero
  const [selectedCharId, setSelectedCharId] = useState<string>(
    initialCharacterId && CHARACTER_BY_ID[initialCharacterId]
      ? initialCharacterId
      : CHARACTERS[0].id,
  );
  const activeCharacter = CHARACTER_BY_ID[selectedCharId] ?? CHARACTERS[0];

  // Mode D state: Multiverse branching selected branch (6 separate lanes)
  const [selectedBranchId, setSelectedBranchId] = useState<string>(UNIVERSES[0].id);
  const activeBranchUniverse =
    UNIVERSE_BY_ID[selectedBranchId] ?? UNIVERSES[0];

  const handleChronoStep = (nextIndex: number) => {
    const clamped = Math.max(0, Math.min(mcuChronoEntries.length - 1, nextIndex));
    setChronoIndex(clamped);
    const target = mcuChronoEntries[clamped];
    if (target) {
      if (target.kind === 'movie') {
        onShiftEnvironment(target.movie.visualExperience.environment);
      } else {
        onShiftEnvironment('violet-multiverse');
      }
    }
  };

  return (
    <main className="relative z-10 min-h-screen pt-22 pb-20 px-4 sm:px-8">
      <div className="mx-auto max-w-[1380px] space-y-8">
        {/* Header & Five Distinct Mode Selector */}
        <header className="space-y-5">
          <div>
            <p className="text-xs tracking-[0.22em] uppercase text-[#38BDF8]">
              Five Interactive Temporal Architectures · {releaseMovies.length} Films & {SERIES.length} Optional MCU Series
            </p>
            <h1 className="font-display text-3xl sm:text-5xl font-semibold text-white tracking-wide mt-1">
              Timeline Explorer
            </h1>
            <p className="text-sm text-[#A8B3C7] mt-1 max-w-3xl">
              {MODE_TABS.find((t) => t.id === mode)?.shortDesc}
            </p>
          </div>

          <div
            className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2"
            role="tablist"
            aria-label="Choose timeline architecture"
          >
            {MODE_TABS.map((tab) => {
              const Icon = tab.icon;
              const active = tab.id === mode;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => onChangeMode(tab.id)}
                  className={`px-3.5 py-3 rounded-xl text-left border transition-colors cursor-pointer flex items-center gap-2.5 ${
                    active
                      ? 'bg-[#38BDF8]/18 border-[#38BDF8]/70 text-white'
                      : 'bg-[#070C18]/88 border-white/10 text-[#B8C4D8] hover:border-white/25 hover:text-white'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 shrink-0 ${active ? 'text-[#38BDF8]' : 'text-[#8B98B0]'}`}
                    aria-hidden="true"
                  />
                  <span className="text-xs font-semibold truncate">{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Beginner-Friendly Explanation for Active Timeline Architecture */}
          <div className="rounded-xl bg-[#070C18]/92 border border-white/10 px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1 max-w-4xl">
              <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#E2B76E]">
                Beginner Guide · {MODE_BEGINNER_GUIDES[mode].title}
              </div>
              <p className="text-xs sm:text-sm text-[#C1CCDF] leading-relaxed">
                {MODE_BEGINNER_GUIDES[mode].guide}
              </p>
            </div>
          </div>
        </header>

        {/* ================================================================
            A. COMPLETE MARVEL RELEASE TIMELINE — Grouped by Year + Filters
           ================================================================ */}
        {mode === 'release' && (
          <section className="space-y-6" aria-label="Complete Marvel Release Timeline">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-[#A8B3C7]">
                  Showing <strong className="text-white">{visibleReleaseMovies.length}</strong> verified theatrical releases (
                  {visibleReleaseMovies[0]?.releaseYear ?? '—'} –{' '}
                  {visibleReleaseMovies[visibleReleaseMovies.length - 1]?.releaseYear ?? '—'}) across{' '}
                  {releaseMoviesByYear.length} release years.
                </p>

                <div className="inline-flex items-center p-1 rounded-lg bg-[#080E1C]/90 border border-white/10">
                  <button
                    type="button"
                    onClick={() => setReleaseOrientation('vertical')}
                    className={`px-3 py-1.5 rounded text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer ${
                      releaseOrientation === 'vertical'
                        ? 'bg-[#38BDF8] text-[#04060B] font-semibold'
                        : 'text-[#A8B3C7] hover:text-white'
                    }`}
                  >
                    <Rows className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>By Year</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setReleaseOrientation('horizontal')}
                    className={`px-3 py-1.5 rounded text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer ${
                      releaseOrientation === 'horizontal'
                        ? 'bg-[#38BDF8] text-[#04060B] font-semibold'
                        : 'text-[#A8B3C7] hover:text-white'
                    }`}
                  >
                    <Columns className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Horizontal Spine</span>
                  </button>
                </div>
              </div>

              {/* Continuity Filter Row */}
              <div
                className="flex items-center gap-1.5 overflow-x-auto pb-1"
                role="tablist"
                aria-label="Filter release timeline by continuity"
              >
                {releaseContinuityOptions.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    role="tab"
                    aria-selected={releaseContinuityFilter === opt.id}
                    onClick={() => setReleaseContinuityFilter(opt.id)}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      releaseContinuityFilter === opt.id
                        ? 'bg-[#38BDF8] text-[#04060B] font-semibold'
                        : 'bg-[#080E1C]/88 border border-white/10 text-[#A8B3C7] hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              {/* Decade & Movie Type Filter Row */}
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#080E1C]/88 border border-white/10">
                  {DECADE_OPTIONS.map((dec) => (
                    <button
                      key={dec}
                      type="button"
                      onClick={() => setReleaseDecadeFilter(dec)}
                      className={`px-2.5 py-1 rounded text-[11px] font-mono-tabular cursor-pointer transition-colors ${
                        releaseDecadeFilter === dec
                          ? 'bg-white text-[#04060B] font-semibold'
                          : 'text-[#A8B3C7] hover:text-white'
                      }`}
                    >
                      {dec === 'all' ? 'All Decades' : dec}
                    </button>
                  ))}
                </div>

                <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#080E1C]/88 border border-white/10">
                  {TYPE_OPTIONS.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setReleaseTypeFilter(t.id)}
                      className={`px-2.5 py-1 rounded text-[11px] font-medium cursor-pointer transition-colors ${
                        releaseTypeFilter === t.id
                          ? 'bg-[#E2B76E] text-[#04060B] font-semibold'
                          : 'text-[#A8B3C7] hover:text-white'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {visibleReleaseMovies.length === 0 ? (
              <div className="rounded-xl bg-[#070C18]/92 border border-white/10 p-8 text-center space-y-3">
                <p className="text-sm text-[#C1CCDF]">
                  No releases match that continuity, decade, and format combination.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setReleaseContinuityFilter('all');
                    setReleaseDecadeFilter('all');
                    setReleaseTypeFilter('all');
                  }}
                  className="px-4 py-2 rounded-lg bg-[#38BDF8] text-[#04060B] text-xs font-semibold cursor-pointer"
                >
                  Reset Timeline Filters
                </button>
              </div>
            ) : releaseOrientation === 'horizontal' ? (
              <div className="relative overflow-x-auto pb-6 pt-4">
                <div className="relative flex items-stretch gap-5 min-w-max px-2">
                  <div
                    className="absolute left-0 right-0 top-[54px] h-[2px] bg-gradient-to-r from-[#38BDF8]/15 via-[#38BDF8]/80 to-[#E2B76E]/70 pointer-events-none"
                    aria-hidden="true"
                  />

                  {visibleReleaseMovies.map((movie) => {
                    const watched = watchedMovieIds.includes(movie.id);
                    return (
                      <button
                        key={movie.id}
                        type="button"
                        onClick={() => onOpenMovie(movie.id)}
                        onMouseEnter={() =>
                          onShiftEnvironment(movie.visualExperience.environment)
                        }
                        className="group relative w-68 shrink-0 text-left flex flex-col pt-3 cursor-pointer"
                      >
                        <div className="flex items-center justify-between text-xs font-mono-tabular mb-3 px-1">
                          <span style={{ color: movie.visualExperience.primaryHex }}>
                            {movie.releaseDate}
                          </span>
                          {watched && <span className="text-[#E2B76E]">Watched</span>}
                        </div>

                        <div
                          className="relative z-10 w-10 h-10 rounded-full bg-[#060B16] border-2 flex items-center justify-center mb-4 transition-transform group-hover:scale-110"
                          style={{
                            borderColor: movie.isMilestone
                              ? '#E2B76E'
                              : movie.visualExperience.primaryHex,
                            boxShadow: `0 0 18px ${movie.visualExperience.primaryHex}55`,
                          }}
                        >
                          <span className="font-mono-tabular text-[11px] font-semibold text-white">
                            {String(movie.releaseYear).slice(2)}
                          </span>
                        </div>

                        <div className="flex-1 rounded-xl bg-[#070C18]/92 border border-white/10 group-hover:border-[#38BDF8]/55 p-4 space-y-3 transition-colors">
                          <div className="flex items-start gap-3">
                            <div className="w-16 shrink-0">
                              <MoviePosterFrame
                                movie={movie}
                                size="xs"
                                showLicenseFooter={false}
                              />
                            </div>
                            <div className="min-w-0 flex-1 space-y-1">
                              <div className="text-[11px] text-[#8B98B0] flex items-center justify-between gap-2">
                                <span className="truncate">{movie.phaseLabel}</span>
                                {movie.movieType === 'animated' && (
                                  <span className="text-[#E2B76E] shrink-0">Animated</span>
                                )}
                              </div>
                              <h2 className="font-display text-base font-semibold text-white group-hover:text-[#38BDF8] transition-colors line-clamp-2">
                                {movie.title}
                              </h2>
                              {movie.isMilestone && movie.milestoneLabel && (
                                <div className="text-[11px] text-[#E2B76E] flex items-center gap-1">
                                  <Sparkles className="w-3 h-3 shrink-0" aria-hidden="true" />
                                  <span className="truncate">{movie.milestoneLabel}</span>
                                </div>
                              )}
                            </div>
                          </div>
                          <p className="text-xs text-[#A8B3C7] line-clamp-2">
                            {movie.storySummary}
                          </p>
                          <div className="pt-2 border-t border-white/6 text-[11px] text-[#8B98B0] flex justify-between">
                            <span className="truncate">{movie.continuityCategory}</span>
                            <span className="font-mono-tabular shrink-0 ml-2">
                              {movie.runtimeMinutes ? `${movie.runtimeMinutes}m` : '—'}
                            </span>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              /* Grouped By Year Vertical Release Chronicle */
              <div className="space-y-8">
                {releaseMoviesByYear.map(([year, yearMovies]) => (
                  <div
                    key={year}
                    className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start"
                  >
                    <div className="md:col-span-2 md:sticky md:top-24">
                      <div className="font-display text-3xl sm:text-4xl font-semibold text-white font-mono-tabular">
                        {year}
                      </div>
                      <div className="text-xs font-mono-tabular text-[#8B98B0]">
                        {yearMovies.length} {yearMovies.length === 1 ? 'release' : 'releases'}
                      </div>
                    </div>

                    <div className="md:col-span-10 relative pl-6 space-y-3">
                      <div
                        className="absolute left-1.5 top-2 bottom-2 w-[2px] bg-gradient-to-b from-[#38BDF8]/80 via-[#9333EA]/60 to-[#E2B76E]/50"
                        aria-hidden="true"
                      />
                      {yearMovies.map((movie) => {
                        const seen = watchedMovieIds.includes(movie.id);
                        return (
                          <button
                            key={movie.id}
                            type="button"
                            onClick={() => onOpenMovie(movie.id)}
                            onMouseEnter={() =>
                              onShiftEnvironment(movie.visualExperience.environment)
                            }
                            className={`relative w-full text-left rounded-xl bg-[#070C18]/92 border p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors cursor-pointer ${
                              movie.isMilestone
                                ? 'border-[#E2B76E]/45 hover:border-[#E2B76E]'
                                : 'border-white/10 hover:border-[#38BDF8]/55'
                            }`}
                          >
                            <span
                              className="absolute -left-[22px] top-6 w-3 h-3 rounded-full border-2 border-[#04060B]"
                              style={{
                                backgroundColor: movie.isMilestone
                                  ? '#E2B76E'
                                  : movie.visualExperience.primaryHex,
                              }}
                              aria-hidden="true"
                            />
                            <div className="flex items-start gap-4 min-w-0">
                              <div className="w-16 shrink-0">
                                <MoviePosterFrame
                                  movie={movie}
                                  size="xs"
                                  showLicenseFooter={false}
                                />
                              </div>
                              <div className="space-y-1.5 min-w-0">
                                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-mono-tabular text-[#8B98B0]">
                                  <span style={{ color: movie.visualExperience.primaryHex }}>
                                    {movie.releaseDate}
                                  </span>
                                  <span>·</span>
                                  <span>{movie.continuityCategory}</span>
                                  <span>·</span>
                                  <span>{movie.phaseLabel}</span>
                                  {movie.movieType === 'animated' && (
                                    <>
                                      <span>·</span>
                                      <span className="text-[#E2B76E]">Animated</span>
                                    </>
                                  )}
                                  {seen && (
                                    <>
                                      <span>·</span>
                                      <span className="text-[#E2B76E]">Watched</span>
                                    </>
                                  )}
                                </div>
                                <h2 className="font-display text-lg sm:text-xl text-white font-semibold">
                                  {movie.title}
                                </h2>
                                {movie.isMilestone && movie.milestoneLabel && (
                                  <div className="inline-flex items-center gap-1.5 text-xs text-[#E2B76E]">
                                    <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                    <span>Milestone · {movie.milestoneLabel}</span>
                                  </div>
                                )}
                                <p className="text-xs text-[#A8B3C7] max-w-2xl line-clamp-2">
                                  {movie.storySummary}
                                </p>
                              </div>
                            </div>
                            <span className="text-xs font-medium text-[#38BDF8] whitespace-nowrap shrink-0">
                              Inspect Film →
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* ================================================================
            B. MCU CHRONOLOGICAL TIMELINE — Strict MCU Order + Opt-In Series
           ================================================================ */}
        {mode === 'chronology' && currentChronoEntry && (
          <section className="space-y-6" aria-label="MCU Chronological Timeline">
            {/* Opt-In Disney+ MCU Series Control Strip */}
            <div className="rounded-xl bg-[#070C18]/92 border border-white/12 px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-xs font-semibold text-white">
                  <Tv className="w-4 h-4 text-[#9333EA]" aria-hidden="true" />
                  <span>MCU Sacred Continuity Order (Phases 1–6)</span>
                </div>
                <p className="text-xs text-[#A8B3C7]">
                  Strictly separates MCU canon from Fox X-Men, Raimi/Webb Spider-Man, and SSU realities. Disney+ MCU series stay off by default so theatrical films remain uncluttered.
                </p>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={includeDisneySeries}
                onClick={() => setIncludeDisneySeries((prev) => !prev)}
                className={`px-4 py-2.5 rounded-lg border text-xs font-semibold whitespace-nowrap shrink-0 inline-flex items-center gap-2 transition-colors cursor-pointer ${
                  includeDisneySeries
                    ? 'bg-[#9333EA]/22 border-[#9333EA] text-white'
                    : 'bg-white/5 border-white/14 text-[#C1CCDF] hover:text-white'
                }`}
              >
                <Tv className="w-3.5 h-3.5" aria-hidden="true" />
                <span>
                  {includeDisneySeries
                    ? `Disney+ Series Included (+${SERIES.length})`
                    : `Include Disney+ Series (${SERIES.length})`}
                </span>
              </button>
            </div>

            {/* Active Chronology Stage */}
            <div className="rounded-2xl bg-[#070C18]/92 border border-white/12 p-6 sm:p-10 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
                <div>
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono-tabular text-xs text-[#E2B76E]">
                    <span>
                      MCU Chronology {String(chronoIndex + 1).padStart(2, '0')} of{' '}
                      {String(mcuChronoEntries.length).padStart(2, '0')}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{currentChronoEntry.phaseLabel}</span>
                    {currentChronoEntry.kind === 'series' && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#C084FC]">Disney+ Series</span>
                      </>
                    )}
                  </div>
                  <h2 className="font-display text-2xl sm:text-4xl text-white font-semibold mt-1">
                    {currentChronoEntry.chronologyEra}
                  </h2>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={chronoIndex === 0}
                    onClick={() => handleChronoStep(chronoIndex - 1)}
                    className="h-10 px-4 rounded-lg bg-white/8 hover:bg-white/14 disabled:opacity-35 text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Previous</span>
                  </button>
                  <button
                    type="button"
                    disabled={chronoIndex === mcuChronoEntries.length - 1}
                    onClick={() => handleChronoStep(chronoIndex + 1)}
                    className="h-10 px-4 rounded-lg bg-[#38BDF8] hover:bg-[#7DD3FC] disabled:opacity-35 text-[#04060B] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <span>Next</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {currentChronoEntry.kind === 'movie' ? (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                  <div className="lg:col-span-7 space-y-4">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#A8B3C7]">
                      <span>{currentChronoEntry.movie.phaseLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span>Released {currentChronoEntry.movie.releaseDate}</span>
                      <span aria-hidden="true">·</span>
                      <span>Dir. {currentChronoEntry.movie.director}</span>
                    </div>

                    <h3 className="font-display text-3xl sm:text-4xl text-white font-semibold">
                      {currentChronoEntry.movie.title}
                    </h3>

                    <p className="text-sm sm:text-base text-[#D5DDEB] leading-relaxed">
                      {currentChronoEntry.movie.storySummary}
                    </p>

                    {/* Story Connections */}
                    {currentChronoEntry.movie.connectedMovieIds.length > 0 && (
                      <div className="space-y-1.5">
                        <div className="text-[11px] uppercase tracking-[0.16em] text-[#8B98B0]">
                          Story Connections
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {currentChronoEntry.movie.connectedMovieIds.map((cid) => {
                            const cm = MOVIE_BY_ID[cid];
                            if (!cm) return null;
                            return (
                              <button
                                key={cm.id}
                                type="button"
                                onClick={() => onOpenMovie(cm.id)}
                                className="px-2.5 py-1 rounded bg-white/[0.04] hover:bg-[#38BDF8]/20 border border-white/10 text-xs text-[#D5DDEB] cursor-pointer transition-colors"
                              >
                                {cm.title} ({cm.releaseYear})
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Chronology Certainty Transparency Box */}
                    <div className="rounded-xl bg-[#0B1222] border border-white/10 p-4 space-y-1.5">
                      <div className="flex items-center gap-2 text-xs font-semibold">
                        <AlertCircle
                          className="w-4 h-4 shrink-0"
                          style={{
                            color:
                              currentChronoEntry.chronologyConfidence === 'confirmed'
                                ? '#38BDF8'
                                : currentChronoEntry.chronologyConfidence === 'approximate'
                                  ? '#E2B76E'
                                  : '#C81E3A',
                          }}
                          aria-hidden="true"
                        />
                        <span className="text-white capitalize">
                          Chronology Placement: {currentChronoEntry.chronologyConfidence}
                        </span>
                      </div>
                      <p className="text-xs text-[#A8B3C7] leading-relaxed">
                        {currentChronoEntry.chronologyNote}
                      </p>
                    </div>

                    <div className="pt-2 flex flex-wrap gap-3">
                      <button
                        type="button"
                        onClick={() => onOpenMovie(currentChronoEntry.movie.id)}
                        className="h-10 px-5 rounded-lg bg-[#38BDF8] text-[#04060B] font-semibold text-xs inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <span>Enter Film Details</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="lg:col-span-5 flex items-end gap-4">
                    <div className="w-32 sm:w-40 shrink-0">
                      <MoviePosterFrame movie={currentChronoEntry.movie} size="sm" />
                    </div>
                    <div className="flex-1 aspect-[16/10] rounded-xl overflow-hidden border border-white/12">
                      <ResilientPortrait
                        src={resolveMovieBackdropSrc(currentChronoEntry.movie, 'w780')}
                        alt={currentChronoEntry.movie.imageAlt || currentChronoEntry.movie.title}
                        accentHex={currentChronoEntry.movie.visualExperience.primaryHex}
                        fallbackTitle={currentChronoEntry.movie.title}
                        className="w-full h-full"
                      />
                    </div>
                  </div>
                </div>
              ) : (
                /* Disney+ Optional Series Entry View */
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                  <div className="lg:col-span-8 space-y-4">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#C084FC] font-mono-tabular">
                      <span>Optional Disney+ MCU Series</span>
                      <span aria-hidden="true">·</span>
                      <span>{currentChronoEntry.series.seasons}</span>
                      <span aria-hidden="true">·</span>
                      <span>Premiered {currentChronoEntry.series.releaseYear}</span>
                    </div>

                    <h3 className="font-display text-3xl sm:text-4xl text-white font-semibold">
                      {currentChronoEntry.series.title}
                    </h3>

                    <p className="text-sm sm:text-base text-[#D5DDEB] leading-relaxed">
                      {currentChronoEntry.series.storySummary}
                    </p>

                    <div className="rounded-xl bg-[#0B1222] border border-[#9333EA]/35 p-4 space-y-1.5">
                      <div className="flex items-center gap-2 text-xs font-semibold">
                        <AlertCircle
                          className="w-4 h-4 shrink-0 text-[#C084FC]"
                          aria-hidden="true"
                        />
                        <span className="text-white capitalize">
                          Chronology Placement: {currentChronoEntry.chronologyConfidence}
                        </span>
                      </div>
                      <p className="text-xs text-[#A8B3C7] leading-relaxed">
                        {currentChronoEntry.chronologyNote}
                      </p>
                    </div>

                    {currentChronoEntry.series.connectedMovieIds.length > 0 && (
                      <div className="space-y-1.5">
                        <div className="text-[11px] uppercase tracking-[0.16em] text-[#8B98B0]">
                          Connected Theatrical Films
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {currentChronoEntry.series.connectedMovieIds.map((mid) => {
                            const m = MOVIE_BY_ID[mid];
                            if (!m) return null;
                            return (
                              <button
                                key={m.id}
                                type="button"
                                onClick={() => onOpenMovie(m.id)}
                                className="px-3 py-1.5 rounded-lg bg-[#38BDF8]/15 hover:bg-[#38BDF8]/25 border border-[#38BDF8]/40 text-xs text-white cursor-pointer transition-colors"
                              >
                                {m.title} ({m.releaseYear}) →
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="lg:col-span-4 rounded-xl bg-[#0B1020] border border-[#9333EA]/35 p-6 space-y-3">
                    <div className="text-xs font-mono-tabular text-[#C084FC]">
                      Streaming Companion Entry
                    </div>
                    <div className="font-display text-2xl text-white">
                      {currentChronoEntry.series.title}
                    </div>
                    <p className="text-xs text-[#A8B3C7]">
                      Bridges theatrical MCU films without mixing TV series into the default 74-film cinema catalogue.
                    </p>
                    {currentChronoEntry.series.mainCharacterIds.length > 0 && (
                      <div className="pt-2 border-t border-white/8 flex flex-wrap gap-1.5">
                        {currentChronoEntry.series.mainCharacterIds.map((cid) => {
                          const c = CHARACTER_BY_ID[cid];
                          if (!c) return null;
                          return (
                            <button
                              key={c.id}
                              type="button"
                              onClick={() => onOpenCharacter(c.id)}
                              className="px-2.5 py-1 rounded bg-white/6 hover:bg-white/14 text-xs text-white cursor-pointer"
                            >
                              {c.name}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Chronology Scrubber Bar */}
              <div className="pt-4 border-t border-white/8 flex items-center gap-1.5 overflow-x-auto pb-1">
                {mcuChronoEntries.map((entry, i) => {
                  const title = entry.kind === 'movie' ? entry.movie.title : entry.series.title;
                  return (
                    <button
                      key={`${entry.kind}-${entry.id}`}
                      type="button"
                      onClick={() => handleChronoStep(i)}
                      className={`px-3 py-2 rounded-lg text-xs whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                        i === chronoIndex
                          ? 'bg-white text-[#04060B] border-white font-semibold'
                          : entry.kind === 'series'
                            ? 'bg-[#9333EA]/12 border-[#9333EA]/35 text-[#D8B4FE] hover:text-white'
                            : 'bg-white/[0.03] border-white/8 text-[#A8B3C7] hover:text-white'
                      }`}
                    >
                      <span className="font-mono-tabular mr-1.5">
                        {String(i + 1).padStart(2, '0')}.
                      </span>
                      {entry.kind === 'series' ? `[Series] ${title}` : title}
                    </button>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        {/* ================================================================
            C. CHARACTER TIMELINE — All 24 Figures with Milestones & Variants
           ================================================================ */}
        {mode === 'character' && (
          <section className="space-y-6" aria-label="Character Narrative Timeline">
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {CHARACTERS.map((char) => {
                const active = char.id === activeCharacter.id;
                return (
                  <button
                    key={char.id}
                    type="button"
                    onClick={() => {
                      setSelectedCharId(char.id);
                      onShiftEnvironment(char.environmentPreset);
                    }}
                    className={`px-4 py-2 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                      active
                        ? 'bg-white text-[#04060B] border-white font-semibold'
                        : 'bg-[#070C18]/90 border-white/10 text-[#B8C4D8] hover:text-white'
                    }`}
                  >
                    {char.name}
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Left Character Anchor Summary */}
              <div className="lg:col-span-4 rounded-2xl bg-[#070C18]/92 border border-white/12 overflow-hidden">
                <div className="h-64 relative">
                  <ResilientPortrait
                    src={activeCharacter.portraitUrl}
                    alt={activeCharacter.imageAlt || activeCharacter.name}
                    accentHex={activeCharacter.accentHex}
                    fallbackTitle={activeCharacter.name}
                    caption="Concept Artwork"
                    className="w-full h-full"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#070C18] via-transparent to-transparent pointer-events-none" />
                </div>
                <div className="p-5 space-y-3">
                  <div
                    className="text-xs font-mono-tabular"
                    style={{ color: activeCharacter.accentHex }}
                  >
                    {activeCharacter.continuityCategory}
                  </div>
                  <h2 className="font-display text-2xl font-semibold text-white">
                    {activeCharacter.name}
                  </h2>
                  <p className="text-xs text-[#9AA8C0]">
                    First Appearance: <span className="text-white">{activeCharacter.firstAppearanceLabel}</span>
                  </p>
                  <p className="text-xs text-[#A8B3C7] leading-relaxed">
                    {activeCharacter.summary}
                  </p>
                  <p className="text-[10px] text-[#8B98B0]">
                    {getLicenseStatusLabel(activeCharacter.artworkLicenseStatus)}
                  </p>
                  <button
                    type="button"
                    onClick={() => onOpenCharacter(activeCharacter.id)}
                    className="w-full h-10 rounded-lg bg-white/8 hover:bg-[#38BDF8] hover:text-[#04060B] text-white text-xs font-semibold transition-colors cursor-pointer"
                  >
                    Open Full Character Dossier
                  </button>
                </div>
              </div>

              {/* Right Narrative Milestones & Variant Divergences */}
              <div className="lg:col-span-8 space-y-5">
                {activeCharacter.milestones.map((m, idx) => {
                  const movie = MOVIE_BY_ID[m.movieId];
                  return (
                    <div
                      key={`${m.movieId}-${idx}`}
                      className="rounded-xl bg-[#070C18]/92 border border-white/10 p-5 sm:p-6 flex items-start gap-4"
                    >
                      {movie && (
                        <button
                          type="button"
                          onClick={() => onOpenMovie(movie.id)}
                          className="w-16 shrink-0 cursor-pointer"
                          aria-label={`Open ${movie.title}`}
                        >
                          <MoviePosterFrame
                            movie={movie}
                            size="xs"
                            showLicenseFooter={false}
                          />
                        </button>
                      )}
                      <div className="flex-1 min-w-0 space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="text-xs font-mono-tabular text-[#A8B3C7]">
                            <span style={{ color: activeCharacter.accentHex }}>
                              Chapter 0{idx + 1} · {m.year}
                            </span>
                            {' · '}
                            <span>{movie?.title ?? m.movieId}</span>
                          </div>
                          {movie && (
                            <button
                              type="button"
                              onClick={() => onOpenMovie(movie.id)}
                              className="text-xs text-[#38BDF8] hover:underline cursor-pointer"
                            >
                              Inspect Film →
                            </button>
                          )}
                        </div>
                        <h3 className="font-display text-xl font-semibold text-white">
                          {m.title}
                        </h3>
                        <p className="text-sm text-[#D5DDEB]">{m.eventSummary}</p>
                        <p className="text-xs text-[#9AA8C0]">
                          <strong className="text-white">Pivot:</strong> {m.turningPoint}
                        </p>
                      </div>
                    </div>
                  );
                })}

                {activeCharacter.alternateVersions.length > 0 && (
                  <div className="rounded-xl bg-[#0B1120]/92 border border-white/10 p-5 space-y-3">
                    <h3 className="font-display text-base text-[#E2B76E]">
                      Divergent Multiverse Variants
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {activeCharacter.alternateVersions.map((v) => (
                        <button
                          key={v.name}
                          type="button"
                          onClick={() => onOpenUniverse(v.universeId)}
                          className="p-3.5 rounded-lg bg-white/[0.03] hover:bg-white/[0.07] border border-white/8 text-left cursor-pointer transition-colors"
                        >
                          <div className="text-xs font-semibold text-white">{v.name}</div>
                          <div className="text-[11px] font-mono-tabular text-[#38BDF8] mt-0.5">
                            {v.universeLabel}
                          </div>
                          <p className="text-xs text-[#A8B3C7] mt-1.5">{v.note}</p>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Complete Character Filmography Strip */}
                <div className="rounded-xl bg-[#070C18]/92 border border-white/10 p-5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-base text-white">
                      Complete Connected Filmography ({activeCharacter.connectedMovieIds.length} Films)
                    </h3>
                    <span className="text-[11px] font-mono-tabular text-[#8B98B0]">
                      Click any film to inspect
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {activeCharacter.connectedMovieIds.map((mid) => {
                      const m = MOVIE_BY_ID[mid];
                      if (!m) return null;
                      const seen = watchedMovieIds.includes(m.id);
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => onOpenMovie(m.id)}
                          className="px-3 py-1.5 rounded-md bg-[#0B1222] hover:bg-[#38BDF8]/20 border border-white/10 text-xs text-[#E2E8F5] inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                        >
                          {seen && (
                            <CheckCircle2
                              className="w-3.5 h-3.5 text-[#E2B76E]"
                              aria-hidden="true"
                            />
                          )}
                          <span>{m.title}</span>
                          <span className="font-mono-tabular text-[11px] text-[#8B98B0]">
                            {m.releaseYear} · {m.phaseLabel}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* ================================================================
            D. MULTIVERSE TIMELINE — 6-Lane Branching Dimensional Nexus
           ================================================================ */}
        {mode === 'multiverse' && (
          <section className="space-y-6" aria-label="Branching Multiverse Timeline">
            <div className="rounded-2xl bg-[#070C18]/94 border border-white/12 p-5 sm:p-8 space-y-6">
              <div>
                <h2 className="font-display text-xl sm:text-2xl text-white">
                  Six Separate Continuities & Crossover Convergence Bridges
                </h2>
                <p className="text-xs text-[#A8B3C7] mt-1">
                  Select any reality lane below to inspect its complete film sequence, canon separation, and related characters.
                </p>
              </div>

              {/* Interactive 6-Lane SVG Branching Nexus Diagram */}
              <div className="w-full overflow-x-auto">
                <svg
                  viewBox="0 0 1000 410"
                  className="w-full min-w-[740px] h-auto"
                  role="img"
                  aria-label="Six separate Marvel film continuities branching with multiverse crossover bridges"
                >
                  {/* 1. Central MCU Spine */}
                  <path
                    d="M 40 205 L 960 205"
                    stroke="#38BDF8"
                    strokeWidth={selectedBranchId === 'mcu-earth-199999' ? 4.5 : 3}
                    fill="none"
                  />
                  {/* 2. Upper Branch: Fox X-Men Earth-10005 */}
                  <path
                    d="M 190 205 C 280 205, 320 65, 450 65 L 920 65"
                    stroke="#E2B76E"
                    strokeWidth={selectedBranchId === 'xmen-earth-10005' ? 4 : 2.2}
                    fill="none"
                  />
                  {/* 3. Upper-Mid Branch: Alternate Realities & Fantastic Four */}
                  <path
                    d="M 420 205 C 485 205, 530 132, 640 132 L 940 132"
                    stroke="#9333EA"
                    strokeWidth={selectedBranchId === 'alternate-realities-nexus' ? 4 : 2.2}
                    fill="none"
                  />
                  {/* 4. Lower-Mid Branch: Spider-Man & Spider-Verse */}
                  <path
                    d="M 240 205 C 330 205, 370 282, 490 282 L 920 282"
                    stroke="#C81E3A"
                    strokeWidth={selectedBranchId === 'spider-continuities' ? 4 : 2.2}
                    fill="none"
                  />
                  {/* 5. Bottom-Right Branch: Sony Spider-Man Universe (Earth-688) */}
                  <path
                    d="M 550 282 C 615 282, 645 352, 735 352 L 940 352"
                    stroke="#818CF8"
                    strokeWidth={selectedBranchId === 'ssu-earth-688' ? 4 : 2.2}
                    fill="none"
                  />
                  {/* 6. Lower-Left Pioneer Branch: Blade & Independent Adaptations */}
                  <path
                    d="M 95 205 C 155 205, 190 345, 280 345 L 470 345"
                    stroke="#34D399"
                    strokeWidth={selectedBranchId === 'other-marvel-continuities' ? 4 : 2.2}
                    fill="none"
                  />

                  {/* Crossover Convergence Dashed Bridges */}
                  <path
                    d="M 655 205 L 655 282"
                    stroke="#F4F6FA"
                    strokeOpacity="0.55"
                    strokeDasharray="4 4"
                    strokeWidth="1.6"
                  />
                  <text
                    x="665"
                    y="248"
                    fill="#F4F6FA"
                    fontSize="10.5"
                    fontFamily="IBM Plex Mono, monospace"
                  >
                    No Way Home Rift
                  </text>

                  <path
                    d="M 790 205 L 790 352"
                    stroke="#818CF8"
                    strokeOpacity="0.55"
                    strokeDasharray="4 4"
                    strokeWidth="1.5"
                  />
                  <text
                    x="798"
                    y="322"
                    fill="#A5B4FC"
                    fontSize="10"
                    fontFamily="IBM Plex Mono, monospace"
                  >
                    Symbiote Pull
                  </text>

                  <path
                    d="M 810 65 L 810 132"
                    stroke="#E2B76E"
                    strokeOpacity="0.65"
                    strokeDasharray="4 4"
                    strokeWidth="1.6"
                  />
                  <text
                    x="819"
                    y="104"
                    fill="#E2B76E"
                    fontSize="10.5"
                    fontFamily="IBM Plex Mono, monospace"
                  >
                    TVA / Void Bridge
                  </text>

                  {/* Six Interactive Continuity Nodes */}
                  {[
                    {
                      id: 'mcu-earth-199999',
                      x: 470,
                      y: 205,
                      label: 'MCU Sacred Continuity (37)',
                      color: '#38BDF8',
                    },
                    {
                      id: 'xmen-earth-10005',
                      x: 615,
                      y: 65,
                      label: 'Fox X-Men & Wolverine (13+1)',
                      color: '#E2B76E',
                    },
                    {
                      id: 'alternate-realities-nexus',
                      x: 780,
                      y: 132,
                      label: 'Fantastic Four & Earth-838',
                      color: '#9333EA',
                    },
                    {
                      id: 'spider-continuities',
                      x: 615,
                      y: 282,
                      label: 'Spider-Man & Spider-Verse (8)',
                      color: '#C81E3A',
                    },
                    {
                      id: 'ssu-earth-688',
                      x: 840,
                      y: 352,
                      label: 'Sony SSU Earth-688 (6)',
                      color: '#818CF8',
                    },
                    {
                      id: 'other-marvel-continuities',
                      x: 335,
                      y: 345,
                      label: 'Blade & Independent (8)',
                      color: '#34D399',
                    },
                  ].map((node, branchIndex) => {
                    const active = node.id === selectedBranchId;
                    return (
                      <g
                        key={node.id}
                        transform={`translate(${node.x}, ${node.y})`}
                        className="cursor-pointer"
                        onClick={() => {
                          setSelectedBranchId(node.id);
                          const u = UNIVERSE_BY_ID[node.id];
                          if (u) {
                            if (onFocusTimelineBranch) {
                              onFocusTimelineBranch(branchIndex, u.visualTheme.environment);
                            } else {
                              onShiftEnvironment(u.visualTheme.environment);
                            }
                          }
                        }}
                      >
                        <circle
                          r={active ? 14 : 9}
                          fill="#050811"
                          stroke={node.color}
                          strokeWidth={active ? 3.5 : 2.2}
                        />
                        <text
                          y={active ? -21 : -16}
                          textAnchor="middle"
                          fill="#FFFFFF"
                          fontSize="11.5"
                          fontWeight={active ? '700' : '500'}
                          fontFamily="Plus Jakarta Sans, sans-serif"
                        >
                          {node.label}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>

              {/* Selected Branch Explorer Panel + Movie Sequence & Characters */}
              <div className="pt-5 border-t border-white/10 space-y-5">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="space-y-1.5 max-w-2xl">
                    <div
                      className="text-xs font-mono-tabular"
                      style={{ color: activeBranchUniverse.visualTheme.primaryHex }}
                    >
                      {activeBranchUniverse.designation} · {activeBranchUniverse.eraSpan}
                    </div>
                    <h3 className="font-display text-2xl text-white font-semibold">
                      {activeBranchUniverse.name}
                    </h3>
                    <p className="text-sm text-[#C1CCDF]">
                      {activeBranchUniverse.description}
                    </p>
                    <p className="text-xs text-[#9AA8C0]">
                      <strong className="text-white">Continuity Boundary:</strong>{' '}
                      {activeBranchUniverse.canonNote}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onOpenUniverse(activeBranchUniverse.id)}
                    className="h-11 px-5 rounded-lg bg-[#38BDF8] hover:bg-[#7DD3FC] text-[#04060B] font-semibold text-xs sm:text-sm inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>Enter Selected Reality</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>

                {/* Movie Sequence Inside Selected Branch with 2:3 Poster Strip */}
                <div className="space-y-3">
                  <div className="text-xs font-mono-tabular text-[#8B98B0]">
                    Film Sequence in {activeBranchUniverse.name} ({activeBranchUniverse.movieIds.length} Films)
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-3">
                    {activeBranchUniverse.movieIds.map((mid) => {
                      const m = MOVIE_BY_ID[mid];
                      if (!m) return null;
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => onOpenMovie(m.id)}
                          className="group text-left space-y-1.5 cursor-pointer"
                        >
                          <MoviePosterFrame
                            movie={m}
                            size="xs"
                            showLicenseFooter={false}
                            className="transition-transform duration-300 group-hover:-translate-y-1"
                          />
                          <div className="text-[11px] text-[#E2E8F5] group-hover:text-[#38BDF8] truncate font-medium">
                            {m.title}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Key Characters in Branch */}
                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-white/8">
                  <span className="text-xs text-[#8B98B0]">Key Characters:</span>
                  {activeBranchUniverse.characterIds.map((cid) => {
                    const c = CHARACTER_BY_ID[cid];
                    if (!c) return null;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => onOpenCharacter(c.id)}
                        className="px-2.5 py-1 rounded bg-white/5 hover:bg-white/12 text-xs text-[#38BDF8] hover:text-white cursor-pointer transition-colors"
                      >
                        {c.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </section>
        )}

        {/* ================================================================
            E. SAGA TIMELINE — All 7 Interconnected Sagas & Continuities
           ================================================================ */}
        {mode === 'saga' && (
          <section className="space-y-6" aria-label="Saga and Phase Timeline">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {SAGAS.map((saga) => {
                const sagaMovieIds = saga.phases.flatMap((p) => p.movieIds);
                const uniqueMovieIds = Array.from(new Set(sagaMovieIds));
                const watchedCount = uniqueMovieIds.filter((id) =>
                  watchedMovieIds.includes(id),
                ).length;
                const pct =
                  uniqueMovieIds.length > 0
                    ? Math.round((watchedCount / uniqueMovieIds.length) * 100)
                    : 0;

                return (
                  <article
                    key={saga.id}
                    className="rounded-2xl bg-[#070C18]/92 border border-white/12 p-6 sm:p-7 space-y-5 flex flex-col justify-between"
                  >
                    <div className="space-y-4">
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <div
                            className="text-xs font-mono-tabular"
                            style={{ color: saga.accentHex }}
                          >
                            {saga.span} · {saga.continuityCategory}
                          </div>
                          <h2 className="font-display text-2xl font-semibold text-white mt-1">
                            {saga.name}
                          </h2>
                        </div>
                        <div className="text-right shrink-0">
                          <div className="font-mono-tabular text-sm font-semibold text-white">
                            {pct}%
                          </div>
                          <div className="text-[11px] text-[#8B98B0]">
                            {watchedCount}/{uniqueMovieIds.length} watched
                          </div>
                        </div>
                      </div>

                      <div className="h-1.5 w-full rounded-full bg-white/8 overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{
                            width: `${pct}%`,
                            backgroundColor: saga.accentHex,
                          }}
                        />
                      </div>

                      <p className="text-sm text-[#C1CCDF] leading-relaxed">
                        {saga.description}
                      </p>

                      <div className="space-y-3 pt-2">
                        {saga.phases.map((phase) => (
                          <div
                            key={phase.name}
                            className="p-4 rounded-xl bg-white/[0.03] border border-white/8 space-y-2.5"
                          >
                            <div>
                              <h3 className="text-sm font-semibold text-white">
                                {phase.name}
                              </h3>
                              <p className="text-xs text-[#9AA8C0] mt-0.5">
                                {phase.focus}
                              </p>
                            </div>
                            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                              {phase.movieIds.map((mid) => {
                                const m = MOVIE_BY_ID[mid];
                                if (!m) return null;
                                const seen = watchedMovieIds.includes(m.id);
                                return (
                                  <button
                                    key={m.id}
                                    type="button"
                                    onClick={() => onOpenMovie(m.id)}
                                    className="p-2 rounded-lg bg-[#0B1222] hover:bg-[#38BDF8]/15 border border-white/10 text-left flex items-center gap-2.5 cursor-pointer transition-colors"
                                  >
                                    <div className="w-10 shrink-0">
                                      <MoviePosterFrame
                                        movie={m}
                                        size="xs"
                                        showLicenseFooter={false}
                                      />
                                    </div>
                                    <div className="min-w-0 flex-1">
                                      <div className="text-xs font-medium text-[#E2E8F5] truncate">
                                        {m.title}
                                      </div>
                                      <div className="flex items-center gap-1 text-[10px] font-mono-tabular text-[#8B98B0] mt-0.5">
                                        <span>{m.releaseYear}</span>
                                        {seen && (
                                          <CheckCircle2
                                            className="w-3 h-3 text-[#E2B76E]"
                                            aria-hidden="true"
                                          />
                                        )}
                                      </div>
                                    </div>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="pt-4 border-t border-white/8 flex flex-wrap items-center gap-2 text-xs text-[#8B98B0]">
                      <span>Key Figures:</span>
                      {saga.keyCharacterIds.map((cid) => {
                        const c = CHARACTER_BY_ID[cid];
                        if (!c) return null;
                        return (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => onOpenCharacter(c.id)}
                            className="text-[#38BDF8] hover:text-white cursor-pointer"
                          >
                            {c.name}
                          </button>
                        );
                      })}
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
