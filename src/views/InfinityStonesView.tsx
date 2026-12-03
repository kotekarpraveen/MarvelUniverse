import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Eye,
  FastForward,
  Film,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { getMovieById } from '../data';
import {
  INFINITY_STONES,
  INFINITY_STONE_BY_ID,
  THANOS_QUEST_STEPS,
} from '../data/infinityStones';
import { AudioDirector } from '../engine/audio/AudioDirector';
import { InfinityStageCanvas } from '../components/infinity/InfinityStageCanvas';
import { StoneDetailDossier } from '../components/infinity/StoneDetailDossier';
import { MovieConnectionGraph } from '../components/infinity/MovieConnectionGraph';
import { EndgameTimeHeistChapter } from '../components/infinity/EndgameTimeHeistChapter';
import type {
  InfinityChapterId,
  InfinityStoneId,
  VisualQuality,
} from '../types/multiverse';

interface InfinityStonesViewProps {
  initialChapter?: InfinityChapterId;
  initialStoneId?: InfinityStoneId;
  visualQuality: VisualQuality;
  reducedMotion: boolean;
  onToggleReducedMotion: (enabled: boolean) => void;
  onOpenMovie: (movieId: string) => void;
  onOpenCharacter: (characterId: string) => void;
}

const CHAPTER_TABS: { id: InfinityChapterId; label: string }[] = [
  { id: 'birth', label: 'Cosmic Birth' },
  { id: 'explorer', label: 'Six Stones' },
  { id: 'quest', label: "Thanos's Quest" },
  { id: 'gauntlet', label: 'Infinity Gauntlet' },
];

const GAUNTLET_ORDER: InfinityStoneId[] = [
  'power',
  'space',
  'reality',
  'soul',
  'time',
  'mind',
];

export function InfinityStonesView({
  initialChapter,
  initialStoneId,
  visualQuality,
  reducedMotion,
  onToggleReducedMotion,
  onOpenMovie,
  onOpenCharacter,
}: InfinityStonesViewProps) {
  const [chapter, setChapter] = useState<InfinityChapterId>(
    initialStoneId ? 'explorer' : initialChapter ?? 'birth',
  );
  const [selectedStoneId, setSelectedStoneId] = useState<InfinityStoneId | null>(
    initialStoneId ?? null,
  );
  const [hoveredStoneId, setHoveredStoneId] = useState<InfinityStoneId | null>(null);
  const [birthProgress, setBirthProgress] = useState<number>(reducedMotion ? 1 : 0);
  const [birthReplayToken, setBirthReplayToken] = useState(0);

  // Thanos Quest state
  const [questStepIndex, setQuestStepIndex] = useState(0);
  const [questPlaying, setQuestPlaying] = useState(false);

  // Gauntlet Assembly state (starts empty at 0/6 on the Gauntlet tab, syncs in Quest)
  const [gauntletStones, setGauntletStones] = useState<InfinityStoneId[]>([]);
  const [gauntletAssembling, setGauntletAssembling] = useState(false);

  // Collapsible bottom control dock (Three.js zero-occlusion HUD pattern)
  const [dockOpen, setDockOpen] = useState(true);

  const dossierAnchorRef = useRef<HTMLDivElement | null>(null);

  // Compute stones currently seated on the 3D Gauntlet for the active chapter
  const activeCollectedStones = useMemo<InfinityStoneId[]>(() => {
    if (chapter === 'quest') {
      return THANOS_QUEST_STEPS.slice(0, questStepIndex + 1).map((s) => s.stoneId);
    }
    return gauntletStones;
  }, [chapter, questStepIndex, gauntletStones]);

  // Play original cosmic birth audio cue on birth start/replay
  useEffect(() => {
    if (chapter === 'birth') {
      AudioDirector.playCosmicBirthCue();
    }
  }, [chapter, birthReplayToken]);

  // Auto-advance Thanos's Quest when Play is active
  useEffect(() => {
    if (chapter !== 'quest' || !questPlaying) return;
    const timer = window.setInterval(() => {
      setQuestStepIndex((prev) => {
        if (prev >= THANOS_QUEST_STEPS.length - 1) {
          setQuestPlaying(false);
          return prev;
        }
        const next = prev + 1;
        AudioDirector.playGauntletSlotCue(next + 1, next === 5);
        return next;
      });
    }, 4600);
    return () => window.clearInterval(timer);
  }, [chapter, questPlaying]);

  // Animated Gauntlet assembly sequence (0/6 -> 6/6)
  useEffect(() => {
    if (chapter !== 'gauntlet' || !gauntletAssembling) return;
    const timer = window.setInterval(() => {
      setGauntletStones((prev) => {
        const nextStone = GAUNTLET_ORDER.find((id) => !prev.includes(id));
        if (!nextStone) {
          setGauntletAssembling(false);
          return prev;
        }
        const nextList = [...prev, nextStone];
        AudioDirector.playGauntletSlotCue(nextList.length, nextList.length === 6);
        if (nextList.length === 6) {
          setGauntletAssembling(false);
        }
        return nextList;
      });
    }, 1050);
    return () => window.clearInterval(timer);
  }, [chapter, gauntletAssembling]);

  // Keyboard shortcut 'H' to toggle HUD dock cleanly
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.key.toLowerCase() === 'h' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        setDockOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleSelectChapter = useCallback((next: InfinityChapterId) => {
    setChapter(next);
    setQuestPlaying(false);
    setGauntletAssembling(false);
    if (next === 'birth') {
      setBirthReplayToken((n) => n + 1);
      setBirthProgress(0);
    } else if (next === 'quest') {
      AudioDirector.playGauntletSlotCue(questStepIndex + 1, questStepIndex === 5);
    }
  }, [questStepIndex]);

  const handleSelectStone = useCallback(
    (stoneId: InfinityStoneId, scrollToDossier = false) => {
      AudioDirector.playStoneSignature(stoneId);
      setChapter('explorer');
      setSelectedStoneId(stoneId);
      setQuestPlaying(false);
      setGauntletAssembling(false);
      if (scrollToDossier && dossierAnchorRef.current) {
        dossierAnchorRef.current.scrollIntoView({
          behavior: reducedMotion ? 'auto' : 'smooth',
          block: 'start',
        });
      }
    },
    [reducedMotion],
  );

  const handleSelectQuestStep = useCallback((stepIndex: number) => {
    const clamped = Math.max(0, Math.min(THANOS_QUEST_STEPS.length - 1, stepIndex));
    setQuestStepIndex(clamped);
    setQuestPlaying(false);
    AudioDirector.playGauntletSlotCue(clamped + 1, clamped === 5);
  }, []);

  const handleToggleGauntletStone = useCallback((stoneId: InfinityStoneId) => {
    setGauntletAssembling(false);
    setGauntletStones((prev) => {
      if (prev.includes(stoneId)) {
        return prev.filter((id) => id !== stoneId);
      }
      const next = [...prev, stoneId];
      AudioDirector.playGauntletSlotCue(next.length, next.length === 6);
      return next;
    });
  }, []);

  const handleReplayQuest = useCallback(() => {
    setQuestStepIndex(0);
    setQuestPlaying(true);
    AudioDirector.playGauntletSlotCue(1, false);
  }, []);

  const handleStartGauntletAssembly = useCallback(() => {
    setGauntletStones([]);
    setGauntletAssembling(true);
  }, []);

  const sceneState = useMemo(
    () => ({
      chapter,
      selectedStoneId,
      questStepIndex,
      collectedStones: activeCollectedStones,
      birthReplayToken,
      reducedMotion,
      quality: visualQuality,
    }),
    [
      chapter,
      selectedStoneId,
      questStepIndex,
      activeCollectedStones,
      birthReplayToken,
      reducedMotion,
      visualQuality,
    ],
  );

  const activeStone = selectedStoneId
    ? INFINITY_STONE_BY_ID[selectedStoneId]
    : null;
  const activeQuestStep = THANOS_QUEST_STEPS[questStepIndex] ?? THANOS_QUEST_STEPS[0];
  const activeQuestMovie = getMovieById(activeQuestStep.movieId);
  const hoveredStone = hoveredStoneId ? INFINITY_STONE_BY_ID[hoveredStoneId] : null;

  return (
    <main className="relative z-10 min-h-screen bg-[#04060B] text-[#F4F6FA] pt-16">
      {/* ═══════════════════════════════════════════════════════════════════════
          FULL-VIEWPORT INTERACTIVE 3D COSMIC STAGE
          Zero side panels; zero backdrop-blur over WebGL; collapsible bottom dock
         ═══════════════════════════════════════════════════════════════════════ */}
      <section
        aria-label="Interactive 3D Infinity Stones Experience"
        className="relative w-full h-[84vh] min-h-[600px] max-h-[920px] overflow-hidden border-b border-white/10"
      >
        <InfinityStageCanvas
          sceneState={sceneState}
          onSelectStone={(id) => handleSelectStone(id, false)}
          onHoverStone={setHoveredStoneId}
          onSelectQuestStep={handleSelectQuestStep}
          onBirthProgress={setBirthProgress}
        />

        {/* Subtle Top/Bottom Gradient Scrims for Crisp Text Contrast */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-36 bg-gradient-to-b from-[#04060B]/92 via-[#04060B]/48 to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-[#04060B]/95 via-[#04060B]/55 to-transparent"
        />

        {/* Top Minimal Editorial Header & 4-Chapter Switcher */}
        <div className="relative z-10 mx-auto max-w-[1440px] px-4 sm:px-8 pt-3.5 sm:pt-5 flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 lg:gap-4 pointer-events-none">
          <div className="pointer-events-auto space-y-0.5 min-w-0 max-w-xl">
            <p className="text-[11px] sm:text-xs font-medium text-[#A8B3C7] tracking-wide">
              MCU Cosmic Origins · Interactive 3D Observatory
            </p>
            <h1 className="font-display text-base sm:text-xl lg:text-2xl font-semibold text-white tracking-[0.06em] leading-snug">
              {chapter === 'quest'
                ? "THE MAD TITAN'S QUEST — HOW THANOS COLLECTED ALL SIX STONES"
                : chapter === 'gauntlet'
                  ? 'INFINITY GAUNTLET ASSEMBLY'
                  : 'THE INFINITY STONES'}
            </h1>
          </div>

          <div className="pointer-events-auto flex flex-wrap lg:flex-nowrap items-center gap-2 shrink-0">
            <div
              role="tablist"
              aria-label="Infinity Stones experience chapters"
              className="inline-flex items-center p-1 rounded-lg bg-[#070C18]/92 border border-white/12 overflow-x-auto max-w-full"
            >
              {CHAPTER_TABS.map((tab) => {
                const active = chapter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => handleSelectChapter(tab.id)}
                    className={`h-8 sm:h-9 px-2.5 sm:px-3 rounded-md text-[11px] sm:text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-[#E2B76E] text-[#04060B] font-semibold'
                        : 'text-[#C6D0E2] hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => onToggleReducedMotion(!reducedMotion)}
              className={`h-8 sm:h-10 px-2.5 sm:px-3 rounded-lg text-[11px] sm:text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                reducedMotion
                  ? 'bg-[#38BDF8]/20 border-[#38BDF8]/60 text-white'
                  : 'bg-[#070C18]/92 border-white/12 text-[#A8B3C7] hover:text-white'
              }`}
              aria-pressed={reducedMotion}
              title="Toggle reduced motion mode"
            >
              {reducedMotion ? 'Reduced Motion: On' : 'Reduced Motion'}
            </button>
          </div>
        </div>

        {/* Center-Top Cinematic Birth Title Overlay (strictly in Cosmic Birth chapter) */}
        {chapter === 'birth' && (
          <div className="pointer-events-none absolute inset-x-4 sm:inset-x-8 top-[30%] sm:top-[18%] z-10 flex flex-col items-center text-center">
            <h2 className="font-display text-lg sm:text-4xl lg:text-5xl font-semibold text-white tracking-[0.08em] max-w-4xl text-balance-safe drop-shadow-[0_4px_24px_rgba(4,6,11,0.95)]">
              BEFORE CREATION ITSELF, THERE WERE SIX SINGULARITIES.
            </h2>
            <p className="mt-2.5 sm:mt-3 text-xs sm:text-lg text-[#E2B76E] font-medium tracking-wide drop-shadow-[0_2px_12px_rgba(4,6,11,0.95)]">
              Six stones. Six forces. One universe.
            </p>
            <div className="mt-3 sm:mt-4 flex flex-wrap items-center justify-center gap-x-3.5 sm:gap-x-4 gap-y-1 text-[11px] sm:text-xs text-[#D5DDEB]">
              {INFINITY_STONES.map((s) => (
                <span key={s.id} className="inline-flex items-center gap-1.5">
                  <span
                    aria-hidden="true"
                    className="w-2 h-2 rounded-full"
                    style={{ backgroundColor: s.hex }}
                  />
                  <span>{s.aspect}</span>
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Contextual Hover Label for 3D Picked Stone / Socket */}
        {hoveredStone && chapter !== 'birth' && (
          <div className="pointer-events-none hidden sm:block absolute left-1/2 -translate-x-1/2 top-[22%] z-10 px-4 py-2 rounded-lg bg-[#060913]/92 border border-white/15 text-center">
            <p className="font-display text-sm text-white tracking-wider">
              {hoveredStone.name} · {hoveredStone.aspect}
            </p>
            <p className="text-xs text-[#A8B3C7] mt-0.5">
              {hoveredStone.container} · Click to inspect history
            </p>
          </div>
        )}

        {/* Collapsible Bottom Control Dock (100% Unobstructed 3D Center) */}
        <div className="absolute inset-x-0 bottom-4 z-20 px-3 sm:px-6 flex flex-col items-center pointer-events-none">
          <button
            type="button"
            onClick={() => setDockOpen((v) => !v)}
            className="pointer-events-auto mb-1.5 h-7 px-3 rounded-md bg-[#070C18]/94 border border-white/12 text-[11px] font-medium text-[#C6D0E2] hover:text-white inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            aria-expanded={dockOpen}
          >
            {dockOpen ? (
              <>
                <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Hide Controls</span>
              </>
            ) : (
              <>
                <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Show Controls</span>
              </>
            )}
          </button>

          {dockOpen && (
            <div className="pointer-events-auto w-full max-w-[960px] rounded-xl bg-[#070C18]/94 border border-white/12 p-3.5 sm:p-4 shadow-2xl">
              {/* DOCK MODE 1: COSMIC BIRTH */}
              {chapter === 'birth' && (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1.5 flex-1">
                    <div className="flex items-center justify-between text-xs text-[#A8B3C7]">
                      <span>
                        {birthProgress < 0.35
                          ? 'Stage 1 of 3 · Primordial Singularity Compression'
                          : birthProgress < 0.85
                            ? 'Stage 2 of 3 · Cosmic Expansion & Six Energy Streams'
                            : 'Stage 3 of 3 · Six Infinity Stones Formed'}
                      </span>
                      <span className="font-mono-tabular text-white">
                        {Math.round(birthProgress * 100)}%
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#38BDF8] via-[#A855F7] to-[#E2B76E] transition-all duration-300"
                        style={{ width: `${Math.max(8, Math.round(birthProgress * 100))}%` }}
                      />
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setBirthProgress(0);
                        setBirthReplayToken((n) => n + 1);
                      }}
                      className="h-10 px-3.5 rounded-lg bg-[#0D1528] border border-white/12 text-xs font-medium text-[#D5DDEB] hover:text-white inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Replay Intro</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleSelectChapter('explorer')}
                      className="h-10 px-4 rounded-lg bg-[#38BDF8] text-[#04060B] text-xs font-semibold hover:bg-[#7DD3FC] inline-flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <FastForward className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Skip Intro & Explore</span>
                    </button>
                  </div>
                </div>
              )}

              {/* DOCK MODE 2: SIX STONES EXPLORER */}
              {chapter === 'explorer' && (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#A8B3C7]">
                    <span>
                      {activeStone
                        ? `Inspecting ${activeStone.name} (${activeStone.container}) · Drag 3D view to rotate`
                        : 'Select any of the six stones in 3D or below to inspect its container, powers, and MCU timeline'}
                    </span>
                    {activeStone && (
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() =>
                            dossierAnchorRef.current?.scrollIntoView({
                              behavior: reducedMotion ? 'auto' : 'smooth',
                            })
                          }
                          className="text-[#38BDF8] hover:text-[#7DD3FC] font-medium cursor-pointer"
                        >
                          Read Full Lore Below
                        </button>
                        <button
                          type="button"
                          onClick={() => setSelectedStoneId(null)}
                          className="text-[#E2B76E] hover:text-white font-medium cursor-pointer"
                        >
                          Show All Six
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                    {INFINITY_STONES.map((stone) => {
                      const active = selectedStoneId === stone.id;
                      return (
                        <button
                          key={stone.id}
                          type="button"
                          onClick={() => handleSelectStone(stone.id, false)}
                          className={`h-10 px-2.5 rounded-lg border text-xs font-medium inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap cursor-pointer ${
                            active
                              ? 'bg-white/14 border-white/45 text-white'
                              : 'bg-[#0C1324] border-white/10 text-[#C6D0E2] hover:text-white hover:border-white/25'
                          }`}
                        >
                          <span
                            aria-hidden="true"
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{
                              backgroundColor: stone.hex,
                              boxShadow: active ? `0 0 10px ${stone.hex}` : undefined,
                            }}
                          />
                          <span>{stone.aspect}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* DOCK MODE 3: THANOS'S COLLECTION QUEST */}
              {chapter === 'quest' && (
                <div className="space-y-3">
                  <div className="flex flex-col md:flex-row md:items-start justify-between gap-3">
                    <div className="space-y-1 flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs">
                        <span className="font-mono-tabular font-semibold text-[#E2B76E]">
                          {activeQuestStep.stepNumber}/6 Collected
                        </span>
                        <span aria-hidden="true" className="text-white/30">·</span>
                        <span className="font-medium text-white">
                          {INFINITY_STONE_BY_ID[activeQuestStep.stoneId].name} — {activeQuestStep.locationName}
                        </span>
                        <span aria-hidden="true" className="text-white/30">·</span>
                        <span
                          className={
                            activeQuestStep.depiction === 'off-screen'
                              ? 'text-[#FDBA74] font-medium'
                              : 'text-[#7DD3FC]'
                          }
                        >
                          {activeQuestStep.depictionLabel}
                        </span>
                      </div>

                      <p className="text-xs sm:text-sm text-[#D5DDEB] leading-snug">
                        {activeQuestStep.narrative}
                      </p>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#94A3B8] pt-0.5">
                        <span>{activeQuestStep.containerTransition}</span>
                        <span aria-hidden="true">·</span>
                        {activeQuestMovie ? (
                          <button
                            type="button"
                            onClick={() => onOpenMovie(activeQuestMovie.id)}
                            className="text-[#38BDF8] hover:text-white inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Film className="w-3 h-3" aria-hidden="true" />
                            <span>{activeQuestStep.movieContextLabel}</span>
                          </button>
                        ) : (
                          <span>{activeQuestStep.movieContextLabel}</span>
                        )}
                      </div>
                    </div>

                    {/* Playback Controls */}
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleSelectQuestStep(questStepIndex - 1)}
                        disabled={questStepIndex === 0}
                        className="w-9 h-9 rounded-lg bg-[#0D1528] border border-white/12 text-white disabled:opacity-35 inline-flex items-center justify-center hover:border-white/30 transition-colors cursor-pointer disabled:cursor-not-allowed"
                        aria-label="Previous stop"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() => setQuestPlaying((p) => !p)}
                        className="h-9 px-3.5 rounded-lg bg-[#E2B76E] text-[#04060B] text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#F3CE8A] transition-colors whitespace-nowrap cursor-pointer"
                      >
                        {questPlaying ? (
                          <>
                            <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Pause</span>
                          </>
                        ) : (
                          <>
                            <Play className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Play</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleSelectQuestStep(questStepIndex + 1)}
                        disabled={questStepIndex === THANOS_QUEST_STEPS.length - 1}
                        className="w-9 h-9 rounded-lg bg-[#0D1528] border border-white/12 text-white disabled:opacity-35 inline-flex items-center justify-center hover:border-white/30 transition-colors cursor-pointer disabled:cursor-not-allowed"
                        aria-label="Next stop"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>

                      <button
                        type="button"
                        onClick={handleReplayQuest}
                        className="w-9 h-9 rounded-lg bg-[#0D1528] border border-white/12 text-[#D5DDEB] hover:text-white inline-flex items-center justify-center hover:border-white/30 transition-colors cursor-pointer"
                        aria-label="Replay quest"
                        title="Replay Quest"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* 6-Stop Quest Stepper */}
                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5 pt-1 border-t border-white/8">
                    {THANOS_QUEST_STEPS.map((step, idx) => {
                      const active = idx === questStepIndex;
                      const collected = idx <= questStepIndex;
                      const sData = INFINITY_STONE_BY_ID[step.stoneId];
                      return (
                        <button
                          key={step.stoneId}
                          type="button"
                          onClick={() => handleSelectQuestStep(idx)}
                          className={`h-8 px-2 rounded-md text-[11px] font-medium inline-flex items-center justify-center gap-1.5 border transition-colors whitespace-nowrap truncate cursor-pointer ${
                            active
                              ? 'bg-white/14 border-white/40 text-white'
                              : collected
                                ? 'bg-[#0D1528] border-white/12 text-[#D5DDEB]'
                                : 'bg-[#090F1D] border-white/6 text-[#7F8CA6] hover:text-white'
                          }`}
                        >
                          <span
                            aria-hidden="true"
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{
                              backgroundColor: collected ? sData.hex : 'rgba(255,255,255,0.2)',
                            }}
                          />
                          <span className="truncate">
                            {step.stepNumber}. {step.locationName.split(' ')[0]}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* DOCK MODE 4: INTERACTIVE INFINITY GAUNTLET ASSEMBLY */}
              {chapter === 'gauntlet' && (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <span className="font-mono-tabular text-sm font-semibold text-[#E2B76E]">
                        {gauntletStones.length}/6 Stones Seated
                      </span>
                      <span className="text-xs text-[#A8B3C7]">
                        {gauntletStones.length === 0
                          ? 'Gauntlet empty · Insert stones below or run the full assembly'
                          : gauntletStones.length === 6
                            ? 'Full six-stone resonance active · Click any stone on the 3D Gauntlet to revisit its history'
                            : 'Click any stone below to seat or remove it, or drag the Gauntlet to inspect'}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleStartGauntletAssembly}
                        className="h-9 px-3.5 rounded-lg bg-[#E2B76E] text-[#04060B] text-xs font-semibold hover:bg-[#F3CE8A] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Assemble All Six</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setGauntletAssembling(false);
                          setGauntletStones([]);
                        }}
                        className="h-9 px-3 rounded-lg bg-[#0D1528] border border-white/12 text-xs font-medium text-[#D5DDEB] hover:text-white transition-colors whitespace-nowrap cursor-pointer"
                      >
                        Empty Gauntlet
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                    {GAUNTLET_ORDER.map((sId, idx) => {
                      const stone = INFINITY_STONE_BY_ID[sId];
                      const seated = gauntletStones.includes(sId);
                      return (
                        <button
                          key={sId}
                          type="button"
                          onClick={() => handleToggleGauntletStone(sId)}
                          className={`h-10 px-2.5 rounded-lg border text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
                            seated
                              ? 'bg-white/14 border-white/40 text-white'
                              : 'bg-[#0C1324] border-white/10 text-[#94A3B8] hover:text-white'
                          }`}
                        >
                          <span
                            aria-hidden="true"
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{
                              backgroundColor: seated ? stone.hex : 'rgba(255,255,255,0.18)',
                              boxShadow: seated ? `0 0 10px ${stone.hex}` : undefined,
                            }}
                          />
                          <span>
                            {idx + 1}. {stone.aspect}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════════════
          BELOW-STAGE EDITORIAL SECTIONS
          1. Selected Stone Deep-Dive Dossier OR Six-Stone Collection Grid
          2. Interactive Movie Connection Explorer (Release vs Chronology)
          3. Endgame & The Time Heist Continuity Chapter
         ═══════════════════════════════════════════════════════════════════════ */}
      <div ref={dossierAnchorRef}>
        {activeStone ? (
          <StoneDetailDossier
            stone={activeStone}
            onSelectStone={(id) => handleSelectStone(id, false)}
            onReturnToCollection={() => setSelectedStoneId(null)}
            onOpenMovie={onOpenMovie}
            onOpenCharacter={onOpenCharacter}
          />
        ) : (
          <section
            aria-labelledby="six-stones-collection-heading"
            className="mx-auto max-w-[1320px] px-4 sm:px-8 py-14 sm:py-20 space-y-8"
          >
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="space-y-2 max-w-2xl">
                <p className="text-xs font-medium text-[#A8B3C7] tracking-wide">
                  Six Aspects of Existence · Click Any Stone to Bring It Forward in 3D
                </p>
                <h2
                  id="six-stones-collection-heading"
                  className="font-display text-2xl sm:text-4xl font-semibold text-white tracking-wide"
                >
                  Explore the Six Infinity Stones
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-3 text-xs">
                <a
                  href="#infinity-movie-graph"
                  className="text-[#38BDF8] hover:text-[#7DD3FC] font-medium"
                >
                  Jump to Movie Graph
                </a>
                <span aria-hidden="true" className="text-white/25">·</span>
                <a
                  href="#endgame-time-heist"
                  className="text-[#E2B76E] hover:text-[#FDE68A] font-medium"
                >
                  Jump to Endgame & Time Heist
                </a>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {INFINITY_STONES.map((stone) => (
                <article
                  key={stone.id}
                  className="group rounded-xl bg-[#090F1E] border border-white/10 hover:border-white/25 transition-colors p-6 flex flex-col justify-between gap-5"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2 text-xs text-[#A8B3C7]">
                      <span className="inline-flex items-center gap-2 font-medium text-white">
                        <span
                          aria-hidden="true"
                          className="w-3 h-3 rounded-full"
                          style={{
                            backgroundColor: stone.hex,
                            boxShadow: `0 0 12px ${stone.hex}`,
                          }}
                        />
                        <span>{stone.colorName} · {stone.aspect}</span>
                      </span>
                      <span className="font-mono-tabular">
                        Slot {stone.gauntletSlotOrder}/6
                      </span>
                    </div>

                    <h3 className="font-display text-xl text-white group-hover:text-[#38BDF8] transition-colors">
                      {stone.name}
                    </h3>

                    <p className="text-xs font-medium text-[#E2B76E]">
                      Container: {stone.container}
                      {stone.secondaryVessel ? ` · ${stone.secondaryVessel}` : ''}
                    </p>

                    <p className="text-sm text-[#B8C4D8] leading-relaxed">
                      {stone.powerSummary}
                    </p>
                  </div>

                  <div className="pt-4 border-t border-white/8 flex items-center justify-between gap-3">
                    <span className="text-xs font-mono-tabular text-[#94A3B8]">
                      {stone.movieConnections.length} Connected Films
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        handleSelectStone(stone.id, false);
                        window.scrollTo({
                          top: 0,
                          behavior: reducedMotion ? 'auto' : 'smooth',
                        });
                      }}
                      className="text-xs font-semibold text-[#38BDF8] hover:text-[#7DD3FC] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Inspect in 3D</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}
      </div>

      {/* Movie Connection Explorer */}
      <MovieConnectionGraph
        selectedStoneId={selectedStoneId}
        onSelectStone={(id) => {
          handleSelectStone(id, false);
          window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
        }}
        onOpenMovie={onOpenMovie}
        onOpenCharacter={onOpenCharacter}
      />

      {/* Endgame & The Time Heist Continuity Chapter */}
      <EndgameTimeHeistChapter
        onSelectStone={(id) => {
          handleSelectStone(id, false);
          window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
        }}
        onOpenMovie={onOpenMovie}
        onOpenCharacter={onOpenCharacter}
      />
    </main>
  );
}
