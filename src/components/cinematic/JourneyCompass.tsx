import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Check, Compass, X } from 'lucide-react';
import {
  getCharacterById,
  getMovieById,
  getUniverseById,
  MOVIES,
  UNIVERSES,
} from '../../data';
import type { Character, RouteState } from '../../types/multiverse';

const STORAGE_KEY = 'marvelverse_journey_stages_v1';

export interface JourneyStage {
  step: number;
  id: string;
  label: string;
  shortLabel: string;
  targetRoute: RouteState;
}

const JOURNEY_STAGES: JourneyStage[] = [
  {
    step: 1,
    id: 'arrival',
    label: 'Arrival',
    shortLabel: 'Arrival',
    targetRoute: { name: 'home' },
  },
  {
    step: 2,
    id: 'entry',
    label: 'Multiverse Entry',
    shortLabel: 'Entry',
    targetRoute: { name: 'home' },
  },
  {
    step: 3,
    id: 'discovery',
    label: 'Universe Discovery',
    shortLabel: 'Realities',
    targetRoute: { name: 'universes' },
  },
  {
    step: 4,
    id: 'character',
    label: 'Character Encounter',
    shortLabel: 'Characters',
    targetRoute: { name: 'characters' },
  },
  {
    step: 5,
    id: 'timeline',
    label: 'Watch Guide & Timelines',
    shortLabel: 'Watch Guide',
    targetRoute: { name: 'timelines', timelineMode: 'guide' },
  },
  {
    step: 6,
    id: 'multiverse',
    label: 'Multiverse Connections',
    shortLabel: 'Multiverse',
    targetRoute: { name: 'timelines', timelineMode: 'multiverse' },
  },
  {
    step: 7,
    id: 'personal',
    label: 'Personal Journey',
    shortLabel: 'My Journey',
    targetRoute: { name: 'watchlist' },
  },
];

interface JourneyCompassProps {
  currentRoute: RouteState;
  introCompleted: boolean;
  homeCharacter: Character;
  galleryCharacter: Character;
  watchedCount: number;
  watchlistCount: number;
  openSignal: number;
  onNavigate: (next: RouteState) => void;
  onEnterMultiverse: () => void;
}

function loadVisitedStages(): number[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [1];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.filter((n): n is number => typeof n === 'number' && n >= 1 && n <= 7);
    }
  } catch {
    // ignore storage access issues
  }
  return [1];
}

function resolveStageNumber(route: RouteState, introCompleted: boolean): number {
  if (route.name === 'home') {
    return introCompleted ? 2 : 1;
  }
  if (route.name === 'universes' || route.name === 'universe-detail') {
    return 3;
  }
  if (route.name === 'characters' || route.name === 'character-detail') {
    return 4;
  }
  if (route.name === 'movies' || route.name === 'movie-detail') {
    return 5;
  }
  if (route.name === 'timelines') {
    if (route.timelineMode === 'multiverse' || route.timelineMode === 'saga') {
      return 6;
    }
    return 5;
  }
  if (route.name === 'watchlist') {
    return 7;
  }
  return 6;
}

export function JourneyCompass({
  currentRoute,
  introCompleted,
  homeCharacter,
  galleryCharacter,
  watchedCount,
  watchlistCount,
  openSignal,
  onNavigate,
  onEnterMultiverse,
}: JourneyCompassProps) {
  const [expanded, setExpanded] = useState(false);
  const [visitedSteps, setVisitedSteps] = useState<number[]>(loadVisitedStages);

  const activeStep = resolveStageNumber(currentRoute, introCompleted);
  const activeStage = JOURNEY_STAGES[activeStep - 1] ?? JOURNEY_STAGES[0];
  const nextStage = JOURNEY_STAGES[activeStep] ?? null;

  useEffect(() => {
    if (openSignal > 0) {
      setExpanded(true);
    }
  }, [openSignal]);

  useEffect(() => {
    setVisitedSteps((prev) => {
      if (prev.includes(activeStep)) return prev;
      const merged = [...prev, activeStep].sort((a, b) => a - b);
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
      } catch {
        // ignore storage quota errors
      }
      return merged;
    });
  }, [activeStep]);

  const orientation = useMemo(() => {
    if (currentRoute.name === 'home') {
      const homeUniv = getUniverseById(homeCharacter.universeId);
      return {
        where: introCompleted ? 'Threshold Gateway · Deep Space' : 'Deep Space Arrival',
        universe: homeUniv
          ? `${homeUniv.name} (${homeUniv.designation})`
          : homeCharacter.continuityCategory,
        seeing: `A dimensional portal anchored by ${homeCharacter.name}. Marvel films span ${UNIVERSES.length} separate cinematic realities—not one single canon.`,
        why: 'Understanding which reality a story belongs to prevents confusion between MCU canon, X-Men, Spider-Man continuities, and standalone adaptations.',
        nextLabel: 'Step 3: Explore 6 Film Realities',
      };
    }

    if (currentRoute.name === 'universes') {
      return {
        where: 'Multiverse Nexus · 6 Distinct Realities',
        universe: 'All 6 Marvel Film Continuities',
        seeing:
          'Six architecturally distinct 3D gateways floating in deep space—each with its own lighting, ring geometry, and verified canon boundary.',
        why: 'Start with MCU (Earth-199999) for the main interconnected saga, or inspect X-Men, Spider-Man, and Sony continuities independently.',
        nextLabel: 'Step 4: Encounter Iconic Characters',
      };
    }

    if (currentRoute.name === 'universe-detail') {
      const u = getUniverseById(currentRoute.id) ?? UNIVERSES[0];
      return {
        where: `Universe Observatory · ${u.name}`,
        universe: `${u.designation} · ${u.eraSpan}`,
        seeing: `${u.movieIds.length} theatrical films verified inside ${u.name}. ${u.shortTagline}`,
        why: u.canonNote,
        nextLabel: 'Step 4: Meet Key Characters',
      };
    }

    if (currentRoute.name === 'characters') {
      const u = getUniverseById(galleryCharacter.universeId);
      return {
        where: 'Character Encounter Portal',
        universe: u ? `${u.name} (${u.designation})` : galleryCharacter.continuityCategory,
        seeing: `${galleryCharacter.name} (${galleryCharacter.alias}) framed inside an interactive 3D gateway across ${galleryCharacter.connectedMovieIds.length} films.`,
        why: 'Following one hero’s journey across films is the fastest way for newcomers to experience how Marvel stories interconnect.',
        nextLabel: 'Step 5: Travel Movie Timelines',
      };
    }

    if (currentRoute.name === 'character-detail') {
      const c = getCharacterById(currentRoute.id) ?? galleryCharacter;
      const u = getUniverseById(c.universeId);
      return {
        where: `Character Dossier · ${c.name}`,
        universe: u ? `${u.name} (${u.designation})` : c.continuityCategory,
        seeing: `${c.name}’s full film chronology, defining turning points, and multiverse variants across alternate earths.`,
        why: 'Some characters appear in multiple universes or variants—knowing their origin earth clarifies crossover events.',
        nextLabel: 'Step 5: Explore Film Timelines',
      };
    }

    if (currentRoute.name === 'movies') {
      return {
        where: 'Cinematic Film Showcase',
        universe: `All ${MOVIES.length} Theatrical Films · 6 Continuities`,
        seeing:
          'Full-width atmospheric film stages that shift the 3D environment and ambient score dynamically as you scroll.',
        why: 'Filter by continuity or decade to browse films without mixing MCU canon and alternate studio timelines.',
        nextLabel: 'Step 6: View Multiverse Branches',
      };
    }

    if (currentRoute.name === 'movie-detail') {
      const m = getMovieById(currentRoute.id) ?? MOVIES[0];
      const u = getUniverseById(m.universeId);
      return {
        where: `Film Gateway · ${m.title} (${m.releaseYear})`,
        universe: u ? `${u.name} (${u.designation})` : m.continuityCategory,
        seeing: `Directed by ${m.director} · ${m.phaseLabel}. Includes verified chronology placement and connected films.`,
        why: m.chronologyNote,
        nextLabel: 'Step 6: See Multiverse Connections',
      };
    }

    if (currentRoute.name === 'timelines') {
      const mode = currentRoute.timelineMode ?? 'guide';
      const isBranching = mode === 'multiverse' || mode === 'saga';
      const modeTitle =
        mode === 'guide'
          ? 'Start Here Watch Guide'
          : mode === 'doomsday'
            ? 'Prepare for Avengers: Doomsday'
            : mode === 'chronology'
              ? 'MCU Story Chronology'
              : mode === 'character'
                ? 'Character Journey'
                : 'MCU Release Order';
      return {
        where: isBranching
          ? 'Visual Multiverse Map & Sagas'
          : `Watch Guide · ${modeTitle}`,
        universe:
          mode === 'chronology'
            ? 'MCU Earth-616 / Earth-199999 (Optional Disney+ Series)'
            : mode === 'doomsday'
              ? 'Fan-Curated 3-Tier Preparation Path'
              : 'MCU + Separate Marvel Studio Continuities',
        seeing: isBranching
          ? 'How separate Marvel realities branch on parallel tracks and where verified on-screen crossovers bridge them.'
          : 'Switch cleanly between Start Here, Avengers: Doomsday Prep, MCU Release Order, MCU Story Chronology, and the Visual Multiverse Map.',
        why: isBranching
          ? 'Crossovers like No Way Home and Deadpool & Wolverine bridge distinct studio realities without merging them into one MCU timeline.'
          : 'Official canon boundaries are clearly separated from fan-curated watch recommendations so first-time viewers never get lost.',
        nextLabel: isBranching
          ? 'Step 7: Save Your Personal Journey'
          : 'Step 6: Open Visual Multiverse Map',
      };
    }

    if (currentRoute.name === 'watchlist') {
      return {
        where: 'Personal Multiverse Log',
        universe: `${watchedCount} Watched · ${watchlistCount} Saved Locally`,
        seeing:
          'Your saved watchlist, watched progress, favorite heroes, ambient soundtrack mixer, and 3D performance controls.',
        why: 'All preferences and progress persist directly in your browser—no account required.',
        nextLabel: 'Return to Multiverse Nexus',
      };
    }

    return {
      where: currentRoute.name === 'about' ? 'Catalogue Coverage & Rights' : 'Multiverse Search',
      universe: `${MOVIES.length} Films · ${UNIVERSES.length} Continuities`,
      seeing:
        'Verified dataset audit, continuity boundaries, original procedural audio notes, and instant cross-entity search.',
      why: 'Every continuity classification and asset credit is kept transparent and separated from visual presentation.',
      nextLabel: 'Step 7: Open Your Personal Journey',
    };
  }, [currentRoute, introCompleted, homeCharacter, galleryCharacter, watchedCount, watchlistCount]);

  const handleNextStep = () => {
    if (activeStep <= 2) {
      setExpanded(false);
      onEnterMultiverse();
      return;
    }
    if (nextStage) {
      setExpanded(false);
      onNavigate(nextStage.targetRoute);
      return;
    }
    setExpanded(false);
    onNavigate({ name: 'universes' });
  };

  return (
    <aside
      className={currentRoute.name === 'home' ? 'hidden sm:block fixed left-4 bottom-4 z-30 pointer-events-auto max-w-[calc(100vw-2rem)]' : 'fixed left-4 bottom-4 z-30 pointer-events-auto max-w-[calc(100vw-2rem)]'}
      aria-label="First-Time Visitor Journey Guide"
    >
      {!expanded ? (
        <button
          type="button"
          onClick={() => setExpanded(true)}
          className="h-10 px-3.5 rounded-lg bg-[#070C18]/94 border border-white/14 hover:border-[#38BDF8]/60 text-left inline-flex items-center gap-2.5 text-xs text-[#D5DDEB] hover:text-white transition-colors cursor-pointer shadow-[0_8px_28px_rgba(0,0,0,0.55)]"
          aria-expanded={false}
        >
          <Compass className="w-3.5 h-3.5 text-[#38BDF8] shrink-0" aria-hidden="true" />
          <span className="font-mono-tabular text-[#38BDF8] font-semibold">
            {activeStep}/7
          </span>
          <span className="font-medium text-white">{activeStage.label}</span>
          <span className="hidden sm:inline text-[#8B98B0]" aria-hidden="true">
            ·
          </span>
          <span className="hidden sm:inline text-[#A8B3C7]">Guide</span>
        </button>
      ) : (
        <div className="w-[340px] sm:w-[390px] rounded-xl bg-[#070C18]/96 border border-white/15 p-4 sm:p-5 space-y-3.5 shadow-[0_18px_48px_rgba(0,0,0,0.72)]">
          {/* Header */}
          <div className="flex items-start justify-between gap-3 pb-2.5 border-b border-white/8">
            <div className="min-w-0">
              <p className="text-[11px] tracking-[0.18em] uppercase text-[#38BDF8] font-mono-tabular">
                Explorer Compass · Stage {activeStep} of 7
              </p>
              <h2 className="font-display text-base font-semibold text-white mt-0.5 truncate">
                {orientation.where}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setExpanded(false)}
              className="p-1.5 rounded-md text-[#A8B3C7] hover:text-white hover:bg-white/8 transition-colors cursor-pointer"
              aria-label="Collapse Explorer Compass"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          {/* 4-Point Beginner Orientation Breakdown */}
          <dl className="space-y-2.5 text-xs leading-relaxed">
            <div>
              <dt className="text-[10px] uppercase tracking-[0.16em] text-[#8B98B0]">
                Active Reality
              </dt>
              <dd className="text-white font-medium mt-0.5">{orientation.universe}</dd>
            </div>
            <div>
              <dt className="text-[10px] uppercase tracking-[0.16em] text-[#8B98B0]">
                What You Are Seeing
              </dt>
              <dd className="text-[#C8D3E6] mt-0.5">{orientation.seeing}</dd>
            </div>
            <div>
              <dt className="text-[10px] uppercase tracking-[0.16em] text-[#8B98B0]">
                Why It Matters
              </dt>
              <dd className="text-[#A8B3C7] mt-0.5">{orientation.why}</dd>
            </div>
          </dl>

          {/* 7-Stage Interactive Progress Rail */}
          <div className="pt-2 border-t border-white/8">
            <div className="flex items-center justify-between text-[11px] text-[#8B98B0] mb-2">
              <span>First-Time Journey</span>
              <span className="font-mono-tabular text-[#E2B76E]">
                {visitedSteps.length}/7 Explored
              </span>
            </div>
            <div
              className="grid grid-cols-7 gap-1"
              role="navigation"
              aria-label="Jump to journey stage"
            >
              {JOURNEY_STAGES.map((stage) => {
                const isCurrent = stage.step === activeStep;
                const isDone = visitedSteps.includes(stage.step);
                return (
                  <button
                    key={stage.id}
                    type="button"
                    title={`${stage.step}. ${stage.label}`}
                    onClick={() => {
                      if (stage.step === 2 && currentRoute.name === 'home') {
                        onEnterMultiverse();
                      } else {
                        onNavigate(stage.targetRoute);
                      }
                    }}
                    className={`h-7 rounded-md text-[11px] font-mono-tabular flex items-center justify-center transition-colors cursor-pointer border ${
                      isCurrent
                        ? 'bg-[#38BDF8] text-[#04060B] border-[#38BDF8] font-bold'
                        : isDone
                          ? 'bg-white/10 text-[#E2B76E] border-white/15 hover:bg-white/16'
                          : 'bg-white/[0.03] text-[#8B98B0] border-white/8 hover:text-white hover:bg-white/8'
                    }`}
                  >
                    {isDone && !isCurrent ? (
                      <Check className="w-3 h-3" aria-hidden="true" />
                    ) : (
                      stage.step
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Clear Travel-Next CTA */}
          <button
            type="button"
            onClick={handleNextStep}
            className="w-full h-10 px-4 rounded-lg bg-[#38BDF8] text-[#04060B] font-semibold text-xs inline-flex items-center justify-between hover:bg-[#7DD3FC] transition-colors cursor-pointer"
          >
            <span className="truncate">{orientation.nextLabel}</span>
            <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
          </button>
        </div>
      )}
    </aside>
  );
}
