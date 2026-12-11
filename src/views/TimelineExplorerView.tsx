import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Columns,
  Compass,
  Flame,
  GitBranch,
  History,
  Layers,
  Rows,
  Search,
  Sparkles,
  Tv,
  User,
} from 'lucide-react';
import {
  CHARACTER_BY_ID,
  CHARACTERS,
  getMcuChronologyEntries,
  getMoviesByReleaseDate,
  MCU_RELEASE_YEAR_RANGE,
  MCU_THEATRICAL_COUNT,
  MOVIE_BY_ID,
  SAGAS,
  SERIES,
  TOTAL_CHARACTER_COUNT,
  TOTAL_THEATRICAL_COUNT,
  UNIVERSE_BY_ID,
} from '../data';
import { WatchGuideHub } from '../components/multiverse/WatchGuideHub';
import { VisualMultiverseMap } from '../components/multiverse/VisualMultiverseMap';
import { MultiverseConceptsGuide } from '../components/multiverse/MultiverseConceptsGuide';
import {
  getCharacterPortraitAttribution,
  getCharacterPortraitCaption,
  resolveCharacterPortraitSrc,
  resolveMovieBackdropSrc,
} from '../data/visualAssetRegistry';
import { ResilientPortrait } from '../components/ui/ResilientPortrait';
import { MoviePosterFrame } from '../components/ui/MoviePosterFrame';
import { portalVars } from '../utils/portalStyle';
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
  onToggleWatched?: (movieId: string) => void;
  onChangeMode: (mode: TimelineMode) => void;
  onShiftEnvironment: (preset: EnvironmentPresetId) => void;
  onFocusTimelineBranch?: (branchIndex: number, preset: EnvironmentPresetId) => void;
  onOpenMovie: (movieId: string) => void;
  onOpenUniverse: (universeId: string) => void;
  onOpenCharacter: (characterId: string) => void;
}

const MODE_BEGINNER_GUIDES: Record<TimelineMode, { title: string; guide: string }> = {
  guide: {
    title: 'New to Marvel? Start Here',
    guide:
      'Start with the official Marvel Cinematic Universe (MCU) beginning with Iron Man (2008). Legacy Fox and Sony movies belong to separate continuities—not the MCU—until specific multiverse crossovers connect them.',
  },
  doomsday: {
    title: 'Curated Avengers: Doomsday Preparation Path',
    guide:
      'A fan-curated watch roadmap separating Essential MCU films, Important Multiverse films, and Optional Legacy films from separate studio continuities—strictly grounded in officially released movies.',
  },
  release: {
    title: 'MCU Release Order vs. All Marvel Studio Releases',
    guide: `Defaults to the ${MCU_THEATRICAL_COUNT} official MCU films in theatrical release order (recommended for first-time viewers). Switch filters below if you want to inspect Fox X-Men, Raimi Spider-Man, Amazing Spider-Man, Fox Fantastic Four, or Sony Venom separately.`,
  },
  chronology: {
    title: 'In-Universe MCU Story Chronology',
    guide:
      'Orders only official Marvel Cinematic Universe (Earth-616 / Earth-199999) stories by when events happen inside the story—starting in 1942 with Captain America: The First Avenger, then 1995 with Captain Marvel. Separate studio universes are never mixed in.',
  },
  multiverse: {
    title: 'Visual Multiverse Branch Map & Concepts',
    guide:
      'Shows the MCU alongside five distinct non-MCU studio continuities (Fox X-Men, Raimi Spider-Man, Amazing Spider-Man, Fox Fantastic Four, and Sony Venom/SSU) with verified on-screen crossover bridges and plain-language multiverse definitions.',
  },
  character: {
    title: 'How to Read Character Journeys',
    guide:
      'Pick any hero, anti-hero, or cosmic figure to follow their screen evolution from first appearance through major turning points, plus any alternate-universe variants across other continuities.',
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
    id: 'guide',
    label: 'Start Here',
    shortDesc: 'Beginner MCU watch guide, release vs. chronology explained, separate continuities, and multiverse glossary',
    icon: Compass,
  },
  {
    id: 'doomsday',
    label: 'Doomsday Prep',
    shortDesc: 'Fan-curated 3-tier watch path preparing for Avengers: Doomsday with short explanations for every film',
    icon: Flame,
  },
  {
    id: 'release',
    label: 'MCU Release Order',
    shortDesc: `Official Marvel Studios theatrical release order (${MCU_RELEASE_YEAR_RANGE}) separated cleanly from legacy studio releases`,
    icon: Sparkles,
  },
  {
    id: 'chronology',
    label: 'MCU Chronology',
    shortDesc: 'Strict in-universe MCU story order (1942–2028+) across Phases 1–6 with optional Disney+ series toggle',
    icon: History,
  },
  {
    id: 'multiverse',
    label: 'Multiverse Map',
    shortDesc: 'Visual branch map of separate Marvel film continuities, verified on-screen crossovers, and key concepts',
    icon: GitBranch,
  },
  {
    id: 'character',
    label: 'Characters',
    shortDesc: `First appearances, major milestones, variants, and filmography across all ${TOTAL_CHARACTER_COUNT} figures`,
    icon: User,
  },
  {
    id: 'saga',
    label: 'Sagas & Phases',
    shortDesc: 'Seven interconnected sagas and film continuities with phase-by-phase viewing progress',
    icon: Layers,
  },
];

const MCU_SERIES_COUNT = SERIES.filter((series) => series.continuityCategory === 'Marvel Cinematic Universe').length;

const DECADE_OPTIONS: ('all' | DecadeBucket)[] = ['all', '1980s', '1990s', '2000s', '2010s', '2020s'];
const TYPE_OPTIONS: { id: 'all' | MovieType; label: string }[] = [
  { id: 'all', label: 'All Formats' },
  { id: 'live-action', label: 'Live-Action' },
  { id: 'animated', label: 'Animated' },
];

export function TimelineExplorerView({
  mode,
  initialCharacterId,
  watchedMovieIds,
  onToggleWatched,
  onChangeMode,
  onShiftEnvironment,
  onFocusTimelineBranch,
  onOpenMovie,
  onOpenUniverse,
  onOpenCharacter,
}: TimelineExplorerViewProps) {
  const releaseMovies = useMemo(() => getMoviesByReleaseDate(), []);

  // Mode A state: Default to official MCU Release Order so newcomers never mix MCU with legacy studios
  const [releaseOrientation, setReleaseOrientation] = useState<'vertical' | 'horizontal'>(
    'vertical',
  );
  const [releaseContinuityFilter, setReleaseContinuityFilter] = useState<string>('mcu');
  const [releaseDecadeFilter, setReleaseDecadeFilter] = useState<'all' | DecadeBucket>('all');
  const [releaseTypeFilter, setReleaseTypeFilter] = useState<'all' | MovieType>('all');

  const releaseContinuityOptions = useMemo(
    () => [
      {
        id: 'mcu',
        label: `Official MCU Release Order (${releaseMovies.filter((m) => m.continuityCategory === 'Marvel Cinematic Universe').length})`,
      },
      { id: 'all', label: `All Marvel Studio Releases (${releaseMovies.length})` },
      {
        id: 'xmen',
        label: `Fox X-Men & Wolverine (${releaseMovies.filter((m) => m.continuityCategory === 'X-Men Film Continuity').length})`,
      },
      {
        id: 'raimi',
        label: `Raimi Spider-Man (3)`,
      },
      {
        id: 'webb',
        label: `Amazing Spider-Man (2)`,
      },
      {
        id: 'ssu',
        label: `Sony Venom / SSU (${releaseMovies.filter((m) => m.continuityCategory === 'Sony Spider-Man Universe').length})`,
      },
      {
        id: 'ff',
        label: `Fox Fantastic Four (3)`,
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
        releaseContinuityFilter === 'raimi' &&
        !['spider-man-2002', 'spider-man-2-2004', 'spider-man-3-2007'].includes(m.id)
      ) {
        return false;
      }
      if (
        releaseContinuityFilter === 'webb' &&
        !['the-amazing-spider-man-2012', 'the-amazing-spider-man-2-2014'].includes(m.id)
      ) {
        return false;
      }
      if (releaseContinuityFilter === 'ssu' && m.continuityCategory !== 'Sony Spider-Man Universe') {
        return false;
      }
      if (
        releaseContinuityFilter === 'ff' &&
        ![
          'fantastic-four-2005',
          'fantastic-four-rise-of-the-silver-surfer-2007',
          'fantastic-four-2015',
        ].includes(m.id)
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

  // Interactive MCU navigator: filter the story rail without changing chronology data.
  const [chronoSearch, setChronoSearch] = useState('');
  const [chronoPhaseFilter, setChronoPhaseFilter] = useState('all');
  const chronoPhaseOptions = useMemo(() => {
    const phaseOrder = ['One', 'Two', 'Three', 'Four', 'Five', 'Six'];
    return Array.from(new Set(mcuChronoEntries.map((entry) => entry.phaseLabel))).sort(
      (a, b) => {
        const aPhase = a.match(/Phase (One|Two|Three|Four|Five|Six)/)?.[1] ?? '';
        const bPhase = b.match(/Phase (One|Two|Three|Four|Five|Six)/)?.[1] ?? '';
        return phaseOrder.indexOf(aPhase) - phaseOrder.indexOf(bPhase) || a.localeCompare(b);
      },
    );
  }, [mcuChronoEntries]);
  const filteredChronoEntries = useMemo(() => {
    const query = chronoSearch.trim().toLowerCase();
    return mcuChronoEntries
      .map((entry, index) => ({ entry, index }))
      .filter(({ entry }) => {
        const matchesPhase = chronoPhaseFilter === 'all' || entry.phaseLabel === chronoPhaseFilter;
        const title = entry.kind === 'movie' ? entry.movie.title : entry.series.title;
        const matchesSearch =
          !query ||
          `${title} ${entry.chronologyEra} ${entry.phaseLabel}`.toLowerCase().includes(query);
        return matchesPhase && matchesSearch;
      });
  }, [mcuChronoEntries, chronoPhaseFilter, chronoSearch]);
  const chronologyMovies = mcuChronoEntries.filter((entry) => entry.kind === 'movie');
  const watchedChronologyCount = chronologyMovies.filter(
    (entry) => entry.kind === 'movie' && watchedMovieIds.includes(entry.movie.id),
  ).length;
  const chronologyProgress = Math.round(
    (watchedChronologyCount / Math.max(1, chronologyMovies.length)) * 100,
  );

  useEffect(() => {
    if (
      filteredChronoEntries.length > 0 &&
      !filteredChronoEntries.some(({ index }) => index === chronoIndex)
    ) {
      setChronoIndex(filteredChronoEntries[0].index);
    }
  }, [chronoIndex, filteredChronoEntries]);

  // Mode C state: Character Timeline selected hero
  const [selectedCharId, setSelectedCharId] = useState<string>(
    initialCharacterId && CHARACTER_BY_ID[initialCharacterId]
      ? initialCharacterId
      : CHARACTERS[0].id,
  );
  const activeCharacter = CHARACTER_BY_ID[selectedCharId] ?? CHARACTERS[0];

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
        {/* Header & Watch Guide / Timeline Mode Selector */}
        <header className="space-y-5">
          <div>
            <p className="text-xs tracking-[0.22em] uppercase text-[#38BDF8]">
              MCU Watch Guide, Separate Continuities & Multiverse Map · {releaseMovies.length} Films & {MCU_SERIES_COUNT} Optional MCU Series
            </p>
            <h1 className="font-display text-3xl sm:text-5xl font-semibold text-white tracking-wide mt-1">
              Watch Guide & Timelines
            </h1>
            <p className="text-sm text-[#A8B3C7] mt-1 max-w-3xl">
              {MODE_TABS.find((t) => t.id === mode)?.shortDesc}
            </p>
          </div>

          <div
            className="flex items-center gap-2 overflow-x-auto pb-1 lg:grid lg:grid-cols-7 lg:overflow-visible"
            role="tablist"
            aria-label="Choose watch guide or timeline view"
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
                  className={`px-3.5 py-3 rounded-xl text-left border transition-colors cursor-pointer flex items-center gap-2 whitespace-nowrap shrink-0 ${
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

          {/* Beginner-Friendly Explanation for Active Watch Guide / Timeline Mode */}
          {mode !== 'guide' && mode !== 'doomsday' && (
            <div className="rounded-xl bg-[#070C18]/92 border border-white/10 px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1 max-w-4xl">
                <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#E2B76E]">
                  Guide · {MODE_BEGINNER_GUIDES[mode].title}
                </div>
                <p className="text-xs sm:text-sm text-[#C1CCDF] leading-relaxed">
                  {MODE_BEGINNER_GUIDES[mode].guide}
                </p>
              </div>
              {mode === 'release' && (
                <button
                  type="button"
                  onClick={() => onChangeMode('chronology')}
                  className="h-9 px-3.5 rounded-lg bg-white/6 hover:bg-[#38BDF8] hover:text-[#04060B] border border-white/12 text-xs font-medium text-white whitespace-nowrap shrink-0 cursor-pointer transition-colors self-start sm:self-center"
                >
                  Switch to Story Chronology →
                </button>
              )}
              {mode === 'chronology' && (
                <button
                  type="button"
                  onClick={() => onChangeMode('release')}
                  className="h-9 px-3.5 rounded-lg bg-white/6 hover:bg-[#38BDF8] hover:text-[#04060B] border border-white/12 text-xs font-medium text-white whitespace-nowrap shrink-0 cursor-pointer transition-colors self-start sm:self-center"
                >
                  Switch to MCU Release Order →
                </button>
              )}
            </div>
          )}
        </header>

        {/* ================================================================
            0. START HERE WATCH GUIDE & PREPARE FOR AVENGERS: DOOMSDAY PATH
           ================================================================ */}
        {mode === 'guide' && (
          <WatchGuideHub
            variant="start-here"
            watchedMovieIds={watchedMovieIds}
            onToggleWatched={onToggleWatched}
            onChangeMode={onChangeMode}
            onOpenMovie={onOpenMovie}
            onOpenUniverse={onOpenUniverse}
          />
        )}

        {mode === 'doomsday' && (
          <WatchGuideHub
            variant="doomsday"
            watchedMovieIds={watchedMovieIds}
            onToggleWatched={onToggleWatched}
            onChangeMode={onChangeMode}
            onOpenMovie={onOpenMovie}
            onOpenUniverse={onOpenUniverse}
          />
        )}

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

                        <div
                          style={portalVars(
                            movie.visualExperience.primaryHex,
                            movie.visualExperience.accentHex,
                          )}
                          className="portal-realm-card flex-1 rounded-xl bg-[#070C18]/92 border border-white/10 p-4 space-y-3"
                        >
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
                            style={portalVars(
                              movie.visualExperience.primaryHex,
                              movie.visualExperience.accentHex,
                            )}
                            className={`portal-realm-card-open group relative w-full text-left rounded-xl bg-[#070C18]/92 border p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 cursor-pointer ${
                              movie.isMilestone
                                ? 'border-[#E2B76E]/45'
                                : 'border-white/10'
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
                    ? `Disney+ Series Included (+${MCU_SERIES_COUNT})`
                    : `Include Disney+ Series (${MCU_SERIES_COUNT})`}
                </span>
              </button>
            </div>

            {/* Interactive Timeline Navigator */}
            <div className="rounded-xl bg-[#070C18]/92 border border-white/12 p-4 sm:p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-semibold uppercase tracking-[0.16em] text-[#38BDF8]">
                    Interactive MCU Timeline
                  </div>
                  <p className="text-xs text-[#A8B3C7] mt-1">
                    Search stories, filter by phase, and jump directly to any point in the in-universe sequence.
                  </p>
                </div>
                <div className="min-w-[190px] sm:text-right">
                  <div className="text-xs font-mono-tabular text-white">
                    {watchedChronologyCount} / {chronologyMovies.length} MCU films watched
                  </div>
                  <div
                    className="mt-2 h-1.5 rounded-full bg-white/10 overflow-hidden"
                    role="progressbar"
                    aria-label="MCU film watch progress"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={chronologyProgress}
                  >
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#38BDF8] to-[#E2B76E] transition-all"
                      style={{ width: `${chronologyProgress}%` }}
                    />
                  </div>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-2">
                <label className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#8B98B0]" aria-hidden="true" />
                  <input
                    type="search"
                    value={chronoSearch}
                    onChange={(event) => setChronoSearch(event.target.value)}
                    placeholder="Search films, series, story eras…"
                    aria-label="Search MCU timeline"
                    className="w-full h-10 rounded-lg bg-[#0B1222] border border-white/12 pl-9 pr-3 text-sm text-white placeholder:text-[#718096] outline-none focus:border-[#38BDF8]/70"
                  />
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setChronoSearch('');
                    setChronoPhaseFilter('all');
                  }}
                  disabled={!chronoSearch && chronoPhaseFilter === 'all'}
                  className="h-10 px-3 rounded-lg border border-white/12 text-xs font-medium text-[#C1CCDF] hover:text-white hover:border-white/25 disabled:opacity-35 disabled:cursor-not-allowed"
                >
                  Clear filters
                </button>
              </div>

              <div className="flex items-center gap-2 overflow-x-auto pb-1" role="group" aria-label="Filter MCU timeline by phase">
                <button
                  type="button"
                  aria-pressed={chronoPhaseFilter === 'all'}
                  onClick={() => setChronoPhaseFilter('all')}
                  className={`px-3 py-1.5 rounded-full border text-[11px] font-semibold whitespace-nowrap shrink-0 transition-colors ${
                    chronoPhaseFilter === 'all'
                      ? 'bg-[#38BDF8] border-[#38BDF8] text-[#04060B]'
                      : 'bg-white/[0.03] border-white/10 text-[#A8B3C7] hover:text-white'
                  }`}
                >
                  All Phases
                </button>
                {chronoPhaseOptions.map((phase) => (
                  <button
                    key={phase}
                    type="button"
                    aria-pressed={chronoPhaseFilter === phase}
                    onClick={() => setChronoPhaseFilter(phase)}
                    className={`px-3 py-1.5 rounded-full border text-[11px] font-semibold whitespace-nowrap shrink-0 transition-colors ${
                      chronoPhaseFilter === phase
                        ? 'bg-[#9333EA] border-[#9333EA] text-white'
                        : 'bg-white/[0.03] border-white/10 text-[#A8B3C7] hover:text-white'
                    }`}
                  >
                    {phase}
                  </button>
                ))}
              </div>
              <div className="flex items-center justify-between text-[11px] text-[#8B98B0]">
                <span>{filteredChronoEntries.length} of {mcuChronoEntries.length} timeline entries</span>
                <span>Placement confidence is shown on each story card</span>
              </div>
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
                      Bridges theatrical MCU films without mixing TV series into the default {TOTAL_THEATRICAL_COUNT}-film cinema catalogue.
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
              <div className="pt-4 border-t border-white/8 space-y-2">
                {filteredChronoEntries.length === 0 ? (
                  <p className="py-3 text-center text-xs text-[#A8B3C7]">
                    No timeline entries match those filters. Try another title or phase.
                  </p>
                ) : (
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                    {filteredChronoEntries.map(({ entry, index }) => {
                  const title = entry.kind === 'movie' ? entry.movie.title : entry.series.title;
                  return (
                    <button
                      key={`${entry.kind}-${entry.id}`}
                      type="button"
                      onClick={() => handleChronoStep(index)}
                      className={`px-3 py-2 rounded-lg text-xs whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                        index === chronoIndex
                          ? 'bg-white text-[#04060B] border-white font-semibold'
                          : entry.kind === 'series'
                            ? 'bg-[#9333EA]/12 border-[#9333EA]/35 text-[#D8B4FE] hover:text-white'
                            : 'bg-white/[0.03] border-white/8 text-[#A8B3C7] hover:text-white'
                      }`}
                    >
                      <span className="font-mono-tabular mr-1.5">
                        {String(index + 1).padStart(2, '0')}.
                      </span>
                      {entry.kind === 'series' ? `[Series] ${title}` : title}
                    </button>
                    );
                    })}
                  </div>
                )}
              </div>
            </div>
          </section>
        )}

        {/* ================================================================
            C. CHARACTER TIMELINE — All Characters with Milestones & Variants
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
                <div className="aspect-[4/4.5] relative">
                  <ResilientPortrait
                    src={resolveCharacterPortraitSrc(activeCharacter, 'w342')}
                    alt={activeCharacter.imageAlt || activeCharacter.name}
                    accentHex={activeCharacter.accentHex}
                    fallbackTitle={activeCharacter.name}
                    caption={getCharacterPortraitCaption(activeCharacter)}
                    imgClassName="w-full h-full object-cover object-[50%_16%]"
                    className="w-full h-full"
                  />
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
                  <p className="text-[10px] text-[#9AA8C0]">
                    {getCharacterPortraitAttribution(activeCharacter)}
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
                      style={portalVars(
                        movie?.visualExperience.primaryHex ?? activeCharacter.accentHex,
                        movie?.visualExperience.accentHex ?? activeCharacter.secondaryHex,
                      )}
                      className="portal-realm-card group rounded-xl bg-[#070C18]/92 border border-white/10 p-5 sm:p-6 flex items-start gap-4"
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
                          style={portalVars(activeCharacter.accentHex, '#E2B76E')}
                          className="portal-realm-card p-3.5 rounded-lg bg-white/[0.03] hover:bg-white/[0.07] border border-white/8 text-left cursor-pointer"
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
            D. VISUAL MULTIVERSE BRANCH MAP & CONCEPTS GLOSSARY
           ================================================================ */}
        {mode === 'multiverse' && (
          <section className="space-y-10" aria-label="Visual Multiverse Branch Map">
            <VisualMultiverseMap
              onOpenMovie={onOpenMovie}
              onOpenUniverse={onOpenUniverse}
              onFocusBranchEnvironment={(branchIndex, preset) => {
                if (onFocusTimelineBranch) {
                  onFocusTimelineBranch(branchIndex, preset);
                } else {
                  onShiftEnvironment(preset);
                }
              }}
            />
            <MultiverseConceptsGuide onOpenMovie={onOpenMovie} />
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
                    style={portalVars(saga.accentHex, '#38BDF8')}
                    className="portal-realm-card rounded-2xl bg-[#070C18]/92 border border-white/12 p-6 sm:p-7 space-y-5 flex flex-col justify-between"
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
                                    style={portalVars(
                                      m.visualExperience.primaryHex,
                                      m.visualExperience.accentHex,
                                    )}
                                    className="portal-realm-card group p-2 rounded-lg bg-[#0B1222] border border-white/10 text-left flex items-center gap-2.5 cursor-pointer"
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
