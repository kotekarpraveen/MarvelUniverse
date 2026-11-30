import { useState } from 'react';
import { motion } from 'motion/react';
import { ArrowRight, ChevronDown, ChevronUp, Compass, Film, GitBranch } from 'lucide-react';
import { CHARACTER_BY_ID, MOVIE_BY_ID, UNIVERSES } from '../data';
import { MoviePosterFrame } from '../components/ui/MoviePosterFrame';
import { VisualMultiverseMap } from '../components/multiverse/VisualMultiverseMap';
import { MultiverseConceptsGuide } from '../components/multiverse/MultiverseConceptsGuide';
import { portalVars } from '../utils/portalStyle';
import type { HoveredPortalInfo } from '../engine/three/MultiverseSceneManager';
import type { Universe } from '../types/multiverse';

interface MultiverseExplorerViewProps {
  hoveredPortal: HoveredPortalInfo | null;
  preferredUniverseId: string | null;
  onFocusUniversePortal: (universeId: string | null) => void;
  onEnterUniverse: (universe: Universe) => void;
  onOpenUniverseById: (universeId: string) => void;
  onOpenMovie: (movieId: string) => void;
  onOpenWatchGuide: () => void;
}

export function MultiverseExplorerView({
  hoveredPortal,
  preferredUniverseId,
  onFocusUniversePortal,
  onEnterUniverse,
  onOpenUniverseById,
  onOpenMovie,
  onOpenWatchGuide,
}: MultiverseExplorerViewProps) {
  const [viewMode, setViewMode] = useState<'spatial' | 'map'>('spatial');
  const [selectedUniverseId, setSelectedUniverseId] = useState<string>(UNIVERSES[0].id);
  const [dockOpen, setDockOpen] = useState(true);

  const activeUniverse =
    UNIVERSES.find(
      (u) =>
        u.id === (hoveredPortal?.entityType === 'universe' ? hoveredPortal.entityId : selectedUniverseId),
    ) ?? UNIVERSES[0];

  const featuredChar = CHARACTER_BY_ID[activeUniverse.featuredCharacterId];
  const startingMovie = activeUniverse.movieIds[0]
    ? MOVIE_BY_ID[activeUniverse.movieIds[0]]
    : undefined;

  return (
    <main className="relative z-10 min-h-screen flex flex-col justify-between pt-20 pb-5 px-4 sm:px-8 pointer-events-none">
      {/* Top Minimal Header & Mode Switcher */}
      <div className="mx-auto w-full max-w-[1440px] flex flex-col sm:flex-row sm:items-end justify-between gap-4 pointer-events-auto">
        <div>
          <p className="text-xs tracking-[0.22em] uppercase text-[#38BDF8]">
            Multiverse Nexus · Separate Studio Film Continuities (Never Merged Into One Timeline)
          </p>
          <h1 className="font-display text-2xl sm:text-4xl font-semibold text-white tracking-wider mt-1">
            Explore Distinct Realities
          </h1>
          <p className="text-xs sm:text-sm text-[#A8B3C7] mt-1 max-w-2xl">
            MCU, Fox X-Men, Raimi Spider-Man, Amazing Spider-Man, Fox Fantastic Four, and Sony Venom are separate film worlds. Switch to the Multiverse Map to see every branch and verified crossover.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={onOpenWatchGuide}
            className="h-10 px-3.5 rounded-lg bg-[#080E1C]/92 border border-white/12 text-xs font-medium text-[#E2B76E] hover:border-[#E2B76E]/70 hover:text-[#FDE68A] transition-colors whitespace-nowrap cursor-pointer"
          >
            Start Here Watch Guide →
          </button>

          <div
            className="inline-flex items-center p-1 rounded-lg bg-[#080E1C]/92 border border-white/10"
            role="tablist"
            aria-label="Multiverse exploration mode"
          >
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'spatial'}
              onClick={() => setViewMode('spatial')}
              className={`px-3.5 py-2 rounded-md text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
                viewMode === 'spatial'
                  ? 'bg-[#38BDF8] text-[#04060B] font-semibold'
                  : 'text-[#A8B3C7] hover:text-white'
              }`}
            >
              <Compass className="w-3.5 h-3.5" aria-hidden="true" />
              <span>3D Spatial Nexus</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'map'}
              onClick={() => setViewMode('map')}
              className={`px-3.5 py-2 rounded-md text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
                viewMode === 'map'
                  ? 'bg-[#38BDF8] text-[#04060B] font-semibold'
                  : 'text-[#A8B3C7] hover:text-white'
              }`}
            >
              <GitBranch className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Multiverse Map</span>
            </button>
          </div>
        </div>
      </div>

      {/* Interactive Visual Multiverse Branch Map & Beginner Concepts */}
      {viewMode === 'map' && (
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="mx-auto w-full max-w-[1380px] my-8 space-y-10 pointer-events-auto"
          aria-label="Interactive Multiverse Branch Map"
        >
          <VisualMultiverseMap
            onOpenMovie={onOpenMovie}
            onOpenUniverse={onOpenUniverseById}
          />
          <MultiverseConceptsGuide onOpenMovie={onOpenMovie} />
        </motion.section>
      )}

      {/* Bottom Unified Reality Dock — Touch-Friendly Alternative to Hover & Direct Portal Entry */}
      <div className="mx-auto w-full max-w-[1120px] flex flex-col items-center pointer-events-auto">
        <button
          type="button"
          onClick={() => setDockOpen((v) => !v)}
          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-t-md bg-[#080D1B]/90 border border-b-0 border-white/10 text-[11px] font-medium text-[#A8B3C7] hover:text-white cursor-pointer"
          aria-expanded={dockOpen}
        >
          {dockOpen ? (
            <>
              <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Hide Reality Console</span>
            </>
          ) : (
            <>
              <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Show Reality Console</span>
            </>
          )}
        </button>

        {dockOpen && (
          <div className="w-full rounded-xl bg-[#070C18]/94 border border-white/12 p-4 sm:p-5 space-y-4">
            {/* Active Reality Summary Strip with Beginner Orientation */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-3 border-b border-white/8">
              <div className="space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#A8B3C7]">
                  <span
                    className="font-mono-tabular font-medium"
                    style={{ color: activeUniverse.visualTheme.primaryHex }}
                  >
                    {activeUniverse.designation}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{activeUniverse.continuityCategory}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-tabular">
                    {activeUniverse.movieIds.length} connected films
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{activeUniverse.eraSpan}</span>
                  {preferredUniverseId === activeUniverse.id && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="text-[#E2B76E]">Preferred Reality</span>
                    </>
                  )}
                </div>
                <h2 className="font-display text-lg sm:text-xl font-semibold text-white">
                  {activeUniverse.name}
                </h2>
                <p className="text-xs sm:text-sm text-[#C8D3E6] max-w-3xl">
                  {activeUniverse.shortTagline}
                  {featuredChar ? ` Gateway anchored by ${featuredChar.name}.` : ''}
                </p>
                <p className="text-xs text-[#8F9DB5] max-w-3xl">
                  Canon boundary: {activeUniverse.canonNote}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {startingMovie && (
                  <button
                    type="button"
                    onClick={() => onOpenMovie(startingMovie.id)}
                    style={portalVars(
                      startingMovie.visualExperience.primaryHex,
                      startingMovie.visualExperience.accentHex,
                    )}
                    className="portal-realm-card group h-12 pl-2 pr-4 inline-flex items-center justify-center gap-2.5 rounded-lg bg-white/[0.06] border border-white/12 text-xs font-medium text-[#D5DDEB] hover:text-white whitespace-nowrap cursor-pointer"
                  >
                    <div className="w-6 shrink-0">
                      <MoviePosterFrame
                        movie={startingMovie}
                        size="xs"
                        showLicenseFooter={false}
                      />
                    </div>
                    <Film className="w-3.5 h-3.5 text-[#E2B76E] shrink-0" aria-hidden="true" />
                    <span>
                      Start with {startingMovie.title} ({startingMovie.releaseYear})
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => onEnterUniverse(activeUniverse)}
                  className="h-11 px-5 inline-flex items-center justify-center gap-2 rounded-lg bg-[#38BDF8] text-[#04060B] font-semibold text-sm hover:bg-[#7DD3FC] transition-colors whitespace-nowrap cursor-pointer"
                >
                  <span>Enter Universe</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* All 6 Reality Gateway Selector Tabs */}
            <div
              className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2"
              role="list"
              aria-label="Select a Marvel film continuity"
            >
              {UNIVERSES.map((u) => {
                const selected = u.id === activeUniverse.id;
                return (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => {
                      setSelectedUniverseId(u.id);
                      onFocusUniversePortal(`univ-${u.id}`);
                    }}
                    onDoubleClick={() => onEnterUniverse(u)}
                    style={portalVars(
                      u.visualTheme.primaryHex,
                      u.visualTheme.secondaryHex,
                    )}
                    className={`portal-realm-card px-3 py-2.5 rounded-lg text-left border cursor-pointer ${
                      selected
                        ? 'bg-white/10 border-white/30 text-white'
                        : 'bg-white/[0.03] border-white/8 text-[#B8C4D8] hover:bg-white/[0.07] hover:text-white'
                    }`}
                  >
                    <div className="text-xs font-semibold truncate">{u.name}</div>
                    <div className="text-[11px] font-mono-tabular text-[#8B98B0] truncate mt-0.5">
                      {u.movieIds.length} films · {u.designation}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
