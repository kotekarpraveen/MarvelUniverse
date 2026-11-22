import { useMemo, useState } from 'react';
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
  User,
} from 'lucide-react';
import {
  CHARACTER_BY_ID,
  CHARACTERS,
  getMoviesByChronology,
  getMoviesByReleaseDate,
  MOVIE_BY_ID,
  SAGAS,
  UNIVERSE_BY_ID,
  UNIVERSES,
} from '../data';
import { ResilientPortrait } from '../components/ui/ResilientPortrait';
import type {
  EnvironmentPresetId,
  TimelineMode,
} from '../types/multiverse';

interface TimelineExplorerViewProps {
  mode: TimelineMode;
  initialCharacterId?: string;
  watchedMovieIds: string[];
  onChangeMode: (mode: TimelineMode) => void;
  onShiftEnvironment: (preset: EnvironmentPresetId) => void;
  onOpenMovie: (movieId: string) => void;
  onOpenUniverse: (universeId: string) => void;
  onOpenCharacter: (characterId: string) => void;
}

const MODE_TABS: {
  id: TimelineMode;
  label: string;
  shortDesc: string;
  icon: typeof History;
}[] = [
  {
    id: 'release',
    label: 'Release Timeline',
    shortDesc: 'Glowing dimensional pathway by theatrical release date',
    icon: Sparkles,
  },
  {
    id: 'chronology',
    label: 'Story Chronology',
    shortDesc: 'Sequential camera journey across in-universe eras',
    icon: History,
  },
  {
    id: 'character',
    label: 'Character Timeline',
    shortDesc: 'Individual hero narrative path & variant branches',
    icon: User,
  },
  {
    id: 'multiverse',
    label: 'Multiverse Timeline',
    shortDesc: 'Central reality branching into parallel dimensions',
    icon: GitBranch,
  },
  {
    id: 'saga',
    label: 'Saga Timeline',
    shortDesc: 'Large interconnected phases and story arcs',
    icon: Layers,
  },
];

export function TimelineExplorerView({
  mode,
  initialCharacterId,
  watchedMovieIds,
  onChangeMode,
  onShiftEnvironment,
  onOpenMovie,
  onOpenUniverse,
  onOpenCharacter,
}: TimelineExplorerViewProps) {
  const releaseMovies = useMemo(() => getMoviesByReleaseDate(), []);
  const chronoMovies = useMemo(() => getMoviesByChronology(), []);

  // Mode A state: horizontal vs vertical dimensional pathway + Phase filter
  const [releaseOrientation, setReleaseOrientation] = useState<'horizontal' | 'vertical'>(
    'horizontal',
  );
  const [releasePhaseFilter, setReleasePhaseFilter] = useState<string>('all');

  const releasePhaseOptions = useMemo(
    () => [
      { id: 'all', label: `All (${releaseMovies.length})` },
      {
        id: 'mcu',
        label: `MCU Phases 1–6 (${releaseMovies.filter((m) => m.continuityCategory === 'Marvel Cinematic Universe').length})`,
      },
      { id: 'Phase One', label: 'Phase One (6)' },
      { id: 'Phase Two', label: 'Phase Two (6)' },
      { id: 'Phase Three', label: 'Phase Three (11)' },
      { id: 'Phase Four', label: 'Phase Four (7)' },
      { id: 'Phase Five', label: 'Phase Five (6)' },
      { id: 'Phase Six', label: 'Phase Six (1)' },
      { id: 'xmen', label: 'X-Men (8)' },
      { id: 'spider', label: 'Spider-Man (7)' },
      { id: 'independent', label: 'Independent (4)' },
    ],
    [releaseMovies],
  );

  const visibleReleaseMovies = useMemo(() => {
    if (releasePhaseFilter === 'all') return releaseMovies;
    if (releasePhaseFilter === 'mcu') {
      return releaseMovies.filter(
        (m) => m.continuityCategory === 'Marvel Cinematic Universe',
      );
    }
    if (releasePhaseFilter === 'xmen') {
      return releaseMovies.filter(
        (m) => m.continuityCategory === 'X-Men Film Continuity',
      );
    }
    if (releasePhaseFilter === 'spider') {
      return releaseMovies.filter(
        (m) => m.continuityCategory === 'Spider-Man Film Continuities',
      );
    }
    if (releasePhaseFilter === 'independent') {
      return releaseMovies.filter(
        (m) => m.continuityCategory === 'Other Marvel Film Continuities',
      );
    }
    return releaseMovies.filter((m) => m.phaseLabel === releasePhaseFilter);
  }, [releaseMovies, releasePhaseFilter]);

  // Mode B state: Story Chronology active era step
  const [chronoIndex, setChronoIndex] = useState(0);
  const currentChronoMovie = chronoMovies[chronoIndex] ?? chronoMovies[0];

  // Mode C state: Character Timeline selected hero
  const [selectedCharId, setSelectedCharId] = useState<string>(
    initialCharacterId && CHARACTER_BY_ID[initialCharacterId]
      ? initialCharacterId
      : CHARACTERS[0].id,
  );
  const activeCharacter = CHARACTER_BY_ID[selectedCharId] ?? CHARACTERS[0];

  // Mode D state: Multiverse branching selected branch
  const [selectedBranchId, setSelectedBranchId] = useState<string>(UNIVERSES[0].id);
  const activeBranchUniverse =
    UNIVERSE_BY_ID[selectedBranchId] ?? UNIVERSES[0];

  const handleChronoStep = (nextIndex: number) => {
    const clamped = Math.max(0, Math.min(chronoMovies.length - 1, nextIndex));
    setChronoIndex(clamped);
    const target = chronoMovies[clamped];
    if (target) {
      onShiftEnvironment(target.visualExperience.environment);
    }
  };

  return (
    <main className="relative z-10 min-h-screen pt-22 pb-20 px-4 sm:px-8">
      <div className="mx-auto max-w-[1360px] space-y-8">
        {/* Header & Five Distinct Mode Selector */}
        <header className="space-y-5">
          <div>
            <p className="text-xs tracking-[0.22em] uppercase text-[#38BDF8]">
              Five Distinct Temporal Architectures
            </p>
            <h1 className="font-display text-3xl sm:text-5xl font-semibold text-white tracking-wide mt-1">
              Timeline Explorer
            </h1>
            <p className="text-sm text-[#A8B3C7] mt-1 max-w-2xl">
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
        </header>

        {/* ================================================================
            A. RELEASE TIMELINE — Glowing Dimensional Pathway of Gateways
           ================================================================ */}
        {mode === 'release' && (
          <section className="space-y-6" aria-label="Theatrical Release Timeline">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-[#A8B3C7]">
                  Showing {visibleReleaseMovies.length} verified theatrical releases (
                  {visibleReleaseMovies[0]?.releaseYear ?? '—'} –{' '}
                  {visibleReleaseMovies[visibleReleaseMovies.length - 1]?.releaseYear ?? '—'}). Select any gateway to inspect its film realm.
                </p>

                <div className="inline-flex items-center p-1 rounded-lg bg-[#080E1C]/90 border border-white/10">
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
                    <span>Horizontal Path</span>
                  </button>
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
                    <span>Vertical Path</span>
                  </button>
                </div>
              </div>

              <div
                className="flex items-center gap-1.5 overflow-x-auto pb-1"
                role="tablist"
                aria-label="Filter release timeline by phase"
              >
                {releasePhaseOptions.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    role="tab"
                    aria-selected={releasePhaseFilter === opt.id}
                    onClick={() => setReleasePhaseFilter(opt.id)}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      releasePhaseFilter === opt.id
                        ? 'bg-[#38BDF8] text-[#04060B] font-semibold'
                        : 'bg-[#080E1C]/88 border border-white/10 text-[#A8B3C7] hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {releaseOrientation === 'horizontal' ? (
              <div className="relative overflow-x-auto pb-6 pt-4">
                <div className="relative flex items-stretch gap-5 min-w-max px-2">
                  {/* Luminous dimensional spine */}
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
                        className="group relative w-64 shrink-0 text-left flex flex-col pt-3 cursor-pointer"
                      >
                        <div className="flex items-center justify-between text-xs font-mono-tabular mb-3 px-1">
                          <span style={{ color: movie.visualExperience.primaryHex }}>
                            {movie.releaseDate}
                          </span>
                          {watched && <span className="text-[#E2B76E]">Watched</span>}
                        </div>

                        {/* Circular dimensional gateway node on spine */}
                        <div className="relative z-10 w-10 h-10 rounded-full bg-[#060B16] border-2 flex items-center justify-center mb-4 transition-transform group-hover:scale-110"
                          style={{
                            borderColor: movie.visualExperience.primaryHex,
                            boxShadow: `0 0 18px ${movie.visualExperience.primaryHex}55`,
                          }}
                        >
                          <span className="font-mono-tabular text-[11px] font-semibold text-white">
                            {String(movie.releaseYear).slice(2)}
                          </span>
                        </div>

                        <div className="flex-1 rounded-xl bg-[#070C18]/92 border border-white/10 group-hover:border-[#38BDF8]/55 p-4 space-y-2 transition-colors">
                          <div className="text-[11px] text-[#8B98B0]">
                            {movie.phaseLabel}
                          </div>
                          <h2 className="font-display text-base font-semibold text-white group-hover:text-[#38BDF8] transition-colors">
                            {movie.title}
                          </h2>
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
              <div className="relative pl-8 space-y-4">
                <div
                  className="absolute left-3 top-2 bottom-2 w-[2px] bg-gradient-to-b from-[#38BDF8] via-[#9333EA] to-[#E2B76E]"
                  aria-hidden="true"
                />
                {visibleReleaseMovies.map((movie) => (
                  <button
                    key={movie.id}
                    type="button"
                    onClick={() => onOpenMovie(movie.id)}
                    onMouseEnter={() =>
                      onShiftEnvironment(movie.visualExperience.environment)
                    }
                    className="relative w-full text-left rounded-xl bg-[#070C18]/92 border border-white/10 hover:border-[#38BDF8]/55 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors cursor-pointer"
                  >
                    <span
                      className="absolute -left-[26px] top-6 w-3 h-3 rounded-full border-2 border-[#04060B]"
                      style={{ backgroundColor: movie.visualExperience.primaryHex }}
                      aria-hidden="true"
                    />
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs font-mono-tabular text-[#8B98B0]">
                        <span style={{ color: movie.visualExperience.primaryHex }}>
                          {movie.releaseDate}
                        </span>
                        <span>·</span>
                        <span>{movie.phaseLabel}</span>
                        <span>·</span>
                        <span>{movie.continuityCategory}</span>
                      </div>
                      <h2 className="font-display text-lg text-white font-semibold">
                        {movie.title}
                      </h2>
                      <p className="text-xs text-[#A8B3C7] max-w-2xl line-clamp-1">
                        {movie.storySummary}
                      </p>
                    </div>
                    <span className="text-xs font-medium text-[#38BDF8] whitespace-nowrap shrink-0">
                      Open Film →
                    </span>
                  </button>
                ))}
              </div>
            )}
          </section>
        )}

        {/* ================================================================
            B. STORY CHRONOLOGY — Sequential Camera Journey Through Eras
           ================================================================ */}
        {mode === 'chronology' && currentChronoMovie && (
          <section className="space-y-6" aria-label="In-Universe Story Chronology">
            <div className="rounded-2xl bg-[#070C18]/92 border border-white/12 p-6 sm:p-10 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
                <div>
                  <span className="font-mono-tabular text-xs text-[#E2B76E]">
                    Era Sequence {String(chronoIndex + 1).padStart(2, '0')} of{' '}
                    {String(chronoMovies.length).padStart(2, '0')}
                  </span>
                  <h2 className="font-display text-2xl sm:text-4xl text-white font-semibold mt-1">
                    {currentChronoMovie.chronologyEra}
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
                    <span>Previous Era</span>
                  </button>
                  <button
                    type="button"
                    disabled={chronoIndex === chronoMovies.length - 1}
                    onClick={() => handleChronoStep(chronoIndex + 1)}
                    className="h-10 px-4 rounded-lg bg-[#38BDF8] hover:bg-[#7DD3FC] disabled:opacity-35 text-[#04060B] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <span>Next Era</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-7 space-y-4">
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#A8B3C7]">
                    <span>{currentChronoMovie.continuityCategory}</span>
                    <span aria-hidden="true">·</span>
                    <span>Released {currentChronoMovie.releaseYear}</span>
                    <span aria-hidden="true">·</span>
                    <span>Dir. {currentChronoMovie.director}</span>
                  </div>

                  <h3 className="font-display text-3xl sm:text-4xl text-white font-semibold">
                    {currentChronoMovie.title}
                  </h3>

                  <p className="text-sm sm:text-base text-[#D5DDEB] leading-relaxed">
                    {currentChronoMovie.storySummary}
                  </p>

                  {/* Explicit Chronology Certainty Transparency Box */}
                  <div className="rounded-xl bg-[#0B1222] border border-white/10 p-4 space-y-1.5">
                    <div className="flex items-center gap-2 text-xs font-semibold">
                      <AlertCircle
                        className="w-4 h-4 shrink-0"
                        style={{
                          color:
                            currentChronoMovie.chronologyConfidence === 'confirmed'
                              ? '#38BDF8'
                              : currentChronoMovie.chronologyConfidence === 'approximate'
                                ? '#E2B76E'
                                : '#C81E3A',
                        }}
                        aria-hidden="true"
                      />
                      <span className="text-white capitalize">
                        Chronology Placement: {currentChronoMovie.chronologyConfidence}
                      </span>
                    </div>
                    <p className="text-xs text-[#A8B3C7] leading-relaxed">
                      {currentChronoMovie.chronologyNote}
                    </p>
                  </div>

                  <div className="pt-2 flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={() => onOpenMovie(currentChronoMovie.id)}
                      className="h-10 px-5 rounded-lg bg-[#38BDF8] text-[#04060B] font-semibold text-xs inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <span>Enter Film Details</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenUniverse(currentChronoMovie.universeId)}
                      className="h-10 px-4 rounded-lg bg-white/8 hover:bg-white/14 text-white text-xs font-medium cursor-pointer"
                    >
                      Inspect {UNIVERSE_BY_ID[currentChronoMovie.universeId]?.name}
                    </button>
                  </div>
                </div>

                <div className="lg:col-span-5">
                  <div className="aspect-[4/3] rounded-xl overflow-hidden border border-white/12">
                    <ResilientPortrait
                      src={currentChronoMovie.featuredPortraitUrl}
                      alt={currentChronoMovie.title}
                      accentHex={currentChronoMovie.visualExperience.primaryHex}
                      fallbackTitle={currentChronoMovie.title}
                      className="w-full h-full"
                    />
                  </div>
                </div>
              </div>

              {/* Chronology Scrubber Bar */}
              <div className="pt-4 border-t border-white/8 flex items-center gap-1.5 overflow-x-auto pb-1">
                {chronoMovies.map((m, i) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => handleChronoStep(i)}
                    className={`px-3 py-2 rounded-lg text-xs whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                      i === chronoIndex
                        ? 'bg-white text-[#04060B] border-white font-semibold'
                        : 'bg-white/[0.03] border-white/8 text-[#A8B3C7] hover:text-white'
                    }`}
                  >
                    <span className="font-mono-tabular mr-1.5">
                      {String(i + 1).padStart(2, '0')}.
                    </span>
                    {m.title}
                  </button>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* ================================================================
            C. CHARACTER TIMELINE — Hero-Focused Constellation Arc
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
                    alt={activeCharacter.name}
                    accentHex={activeCharacter.accentHex}
                    fallbackTitle={activeCharacter.name}
                    className="w-full h-full"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#070C18] via-transparent to-transparent" />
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
                  <p className="text-xs text-[#A8B3C7] leading-relaxed">
                    {activeCharacter.summary}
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
                      className="rounded-xl bg-[#070C18]/92 border border-white/10 p-5 sm:p-6 space-y-2.5"
                    >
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
            D. MULTIVERSE TIMELINE — Branching Dimensional River Tree
           ================================================================ */}
        {mode === 'multiverse' && (
          <section className="space-y-6" aria-label="Branching Multiverse Timeline">
            <div className="rounded-2xl bg-[#070C18]/94 border border-white/12 p-5 sm:p-8 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-xl sm:text-2xl text-white">
                    Central Reality & Branching Dimensional Pathways
                  </h2>
                  <p className="text-xs text-[#A8B3C7] mt-1">
                    Select any branch below to inspect its films and crossover convergence events.
                  </p>
                </div>
              </div>

              {/* Interactive SVG Branching Timeline Diagram */}
              <div className="w-full overflow-x-auto">
                <svg
                  viewBox="0 0 960 360"
                  className="w-full min-w-[700px] h-auto"
                  role="img"
                  aria-label="Branching multiverse timelines diverging from a central continuity"
                >
                  {/* Central Sacred Continuity Spine */}
                  <path
                    d="M 40 180 L 920 180"
                    stroke="#38BDF8"
                    strokeWidth="3.5"
                    fill="none"
                  />
                  {/* Upper Branch: X-Men Earth-10005 */}
                  <path
                    d="M 210 180 C 310 180, 350 75, 490 75 L 880 75"
                    stroke="#E2B76E"
                    strokeWidth={selectedBranchId === 'xmen-earth-10005' ? 4 : 2.2}
                    fill="none"
                  />
                  {/* Lower Branch: Spider-Man Continuities */}
                  <path
                    d="M 270 180 C 360 180, 410 285, 530 285 L 880 285"
                    stroke="#C81E3A"
                    strokeWidth={selectedBranchId === 'spider-continuities' ? 4 : 2.2}
                    fill="none"
                  />
                  {/* Upper-Right Fracture: Alternate Realities & Earth-838 */}
                  <path
                    d="M 560 180 C 620 180, 660 128, 760 128 L 900 128"
                    stroke="#9333EA"
                    strokeWidth={selectedBranchId === 'alternate-realities-nexus' ? 4 : 2.2}
                    fill="none"
                  />
                  {/* Lower-Left Pioneer: Independent Other Continuities */}
                  <path
                    d="M 110 180 C 170 180, 200 245, 290 245 L 440 245"
                    stroke="#818CF8"
                    strokeWidth={selectedBranchId === 'other-marvel-continuities' ? 4 : 2.2}
                    fill="none"
                  />

                  {/* Crossover Convergence Dashed Bridges */}
                  <path
                    d="M 660 180 L 660 285"
                    stroke="#F4F6FA"
                    strokeOpacity="0.5"
                    strokeDasharray="4 4"
                    strokeWidth="1.5"
                  />
                  <text
                    x="670"
                    y="238"
                    fill="#F4F6FA"
                    fontSize="10.5"
                    fontFamily="IBM Plex Mono, monospace"
                  >
                    No Way Home Rift
                  </text>

                  <path
                    d="M 790 75 L 790 128"
                    stroke="#E2B76E"
                    strokeOpacity="0.65"
                    strokeDasharray="4 4"
                    strokeWidth="1.5"
                  />
                  <text
                    x="800"
                    y="106"
                    fill="#E2B76E"
                    fontSize="10.5"
                    fontFamily="IBM Plex Mono, monospace"
                  >
                    TVA / Void Bridge
                  </text>

                  {/* Interactive Branch Nodes */}
                  {[
                    {
                      id: 'mcu-earth-199999',
                      x: 470,
                      y: 180,
                      label: 'MCU Sacred Continuity',
                      color: '#38BDF8',
                    },
                    {
                      id: 'xmen-earth-10005',
                      x: 610,
                      y: 75,
                      label: 'Earth-10005 (X-Men)',
                      color: '#E2B76E',
                    },
                    {
                      id: 'spider-continuities',
                      x: 660,
                      y: 285,
                      label: 'Spider-Man Continuities',
                      color: '#C81E3A',
                    },
                    {
                      id: 'alternate-realities-nexus',
                      x: 790,
                      y: 128,
                      label: 'Earth-838 & Dark Dimension',
                      color: '#9333EA',
                    },
                    {
                      id: 'other-marvel-continuities',
                      x: 340,
                      y: 245,
                      label: 'Independent Pioneer Films',
                      color: '#818CF8',
                    },
                  ].map((node) => {
                    const active = node.id === selectedBranchId;
                    return (
                      <g
                        key={node.id}
                        transform={`translate(${node.x}, ${node.y})`}
                        className="cursor-pointer"
                        onClick={() => {
                          setSelectedBranchId(node.id);
                          const u = UNIVERSE_BY_ID[node.id];
                          if (u) onShiftEnvironment(u.visualTheme.environment);
                        }}
                      >
                        <circle
                          r={active ? 14 : 9}
                          fill="#050811"
                          stroke={node.color}
                          strokeWidth={active ? 3.5 : 2.2}
                        />
                        <text
                          y={active ? -22 : -16}
                          textAnchor="middle"
                          fill="#FFFFFF"
                          fontSize="12"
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

              {/* Selected Branch Explorer Panel */}
              <div className="pt-5 border-t border-white/10 flex flex-col md:flex-row md:items-center justify-between gap-4">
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
                </div>

                <button
                  type="button"
                  onClick={() => onOpenUniverse(activeBranchUniverse.id)}
                  className="h-11 px-5 rounded-lg bg-[#38BDF8] hover:bg-[#7DD3FC] text-[#04060B] font-semibold text-xs sm:text-sm inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Enter Selected Branch</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </section>
        )}

        {/* ================================================================
            E. SAGA TIMELINE — Monumental Interconnected Story Arcs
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

                      {/* Viewing Completion Progress Bar */}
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

                      {/* Phases inside the Saga */}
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
                            <div className="flex flex-wrap gap-2">
                              {phase.movieIds.map((mid) => {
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
                                      {m.releaseYear}
                                    </span>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Key Saga Characters */}
                    <div className="pt-4 border-t border-white/8 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="text-[#8B98B0]">Key Figures:</span>
                      <div className="flex flex-wrap gap-2">
                        {saga.keyCharacterIds.map((cid) => {
                          const c = CHARACTER_BY_ID[cid];
                          if (!c) return null;
                          return (
                            <button
                              key={c.id}
                              type="button"
                              onClick={() => onOpenCharacter(c.id)}
                              className="text-[#38BDF8] hover:text-white transition-colors cursor-pointer"
                            >
                              {c.name}
                            </button>
                          );
                        })}
                      </div>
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
