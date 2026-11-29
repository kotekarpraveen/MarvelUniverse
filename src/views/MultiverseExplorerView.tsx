import { useState } from 'react';
import { motion } from 'motion/react';
import { ArrowRight, ChevronDown, ChevronUp, Compass, Film, GitBranch } from 'lucide-react';
import { CHARACTER_BY_ID, CONNECTIONS, MOVIE_BY_ID, UNIVERSES } from '../data';
import { MoviePosterFrame } from '../components/ui/MoviePosterFrame';
import type { HoveredPortalInfo } from '../engine/three/MultiverseSceneManager';
import type { Universe } from '../types/multiverse';

interface MultiverseExplorerViewProps {
  hoveredPortal: HoveredPortalInfo | null;
  preferredUniverseId: string | null;
  onFocusUniversePortal: (universeId: string | null) => void;
  onEnterUniverse: (universe: Universe) => void;
  onOpenMovie: (movieId: string) => void;
}

export function MultiverseExplorerView({
  hoveredPortal,
  preferredUniverseId,
  onFocusUniversePortal,
  onEnterUniverse,
  onOpenMovie,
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
  const universeLinks = CONNECTIONS.filter(
    (c) => c.sourceType === 'universe' && c.targetType === 'universe',
  );

  // Balanced 6-reality constellation layout for the Interactive Connection Map SVG
  const mapCoords: Record<string, { x: number; y: number }> = {
    'mcu-earth-199999': { x: 440, y: 195 },
    'xmen-earth-10005': { x: 165, y: 118 },
    'spider-continuities': { x: 715, y: 118 },
    'ssu-earth-688': { x: 165, y: 342 },
    'alternate-realities-nexus': { x: 440, y: 378 },
    'other-marvel-continuities': { x: 715, y: 342 },
  };

  return (
    <main className="relative z-10 min-h-screen flex flex-col justify-between pt-20 pb-5 px-4 sm:px-8 pointer-events-none">
      {/* Top Minimal Header & Mode Switcher */}
      <div className="mx-auto w-full max-w-[1440px] flex flex-col sm:flex-row sm:items-end justify-between gap-4 pointer-events-auto">
        <div>
          <p className="text-xs tracking-[0.22em] uppercase text-[#38BDF8]">
            Multiverse Nexus · {UNIVERSES.length} Independent Continuities
          </p>
          <h1 className="font-display text-2xl sm:text-4xl font-semibold text-white tracking-wider mt-1">
            Explore Distinct Realities
          </h1>
          <p className="text-xs sm:text-sm text-[#A8B3C7] mt-1 max-w-2xl">
            Not all Marvel films happen in the same world. Hover or pick any of the {UNIVERSES.length} unique 3D dimensional gateways to understand its universe, starting film, and canon boundaries.
          </p>
        </div>

        <div
          className="inline-flex items-center p-1 rounded-lg bg-[#080E1C]/92 border border-white/10 self-start sm:self-auto"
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
            <span>Connection Map</span>
          </button>
        </div>
      </div>

      {/* Optional Interactive Relationship Map Mode */}
      {viewMode === 'map' && (
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="mx-auto w-full max-w-5xl my-6 rounded-2xl bg-[#060B16]/94 border border-white/12 p-5 sm:p-8 pointer-events-auto"
          aria-label="Interactive Multiverse Continuity Connection Map"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
            <h2 className="font-display text-lg text-white tracking-wide">
              Cross-Continuity Dimensional Bridges
            </h2>
            <p className="text-xs text-[#A8B3C7]">
              Click any of the {UNIVERSES.length} reality nodes to focus, or double-click to travel through its portal
            </p>
          </div>

          <div className="w-full overflow-x-auto">
            <svg
              viewBox="0 0 880 470"
              className="w-full min-w-[640px] h-auto"
              role="img"
              aria-label="Graph connecting all six Marvel film continuities"
            >
              {/* Curved dimensional crossover bridges */}
              {universeLinks.map((link) => {
                const a = mapCoords[link.sourceId];
                const b = mapCoords[link.targetId];
                if (!a || !b) return null;
                const mx = (a.x + b.x) / 2;
                const my = (a.y + b.y) / 2 - 26;
                const isHighlighted =
                  link.sourceId === activeUniverse.id ||
                  link.targetId === activeUniverse.id;
                return (
                  <g key={link.id}>
                    <path
                      d={`M ${a.x} ${a.y} Q ${mx} ${my} ${b.x} ${b.y}`}
                      fill="none"
                      stroke={isHighlighted ? '#38BDF8' : 'rgba(168,179,199,0.28)'}
                      strokeWidth={isHighlighted ? 2.4 : 1.4}
                      strokeDasharray={isHighlighted ? 'none' : '5 5'}
                    />
                    <text
                      x={mx}
                      y={my - 4}
                      textAnchor="middle"
                      fill={isHighlighted ? '#E2B76E' : '#7E8CA6'}
                      fontSize="11"
                      fontFamily="Plus Jakarta Sans, sans-serif"
                    >
                      {link.relationship}
                    </text>
                  </g>
                );
              })}

              {/* All 6 Universe Nodes */}
              {UNIVERSES.map((u) => {
                const pos = mapCoords[u.id];
                if (!pos) return null;
                const isSelected = u.id === activeUniverse.id;
                return (
                  <g
                    key={u.id}
                    transform={`translate(${pos.x}, ${pos.y})`}
                    className="cursor-pointer"
                    onClick={() => {
                      setSelectedUniverseId(u.id);
                      onFocusUniversePortal(`univ-${u.id}`);
                    }}
                    onDoubleClick={() => onEnterUniverse(u)}
                  >
                    <circle
                      r={isSelected ? 40 : 32}
                      fill="#070C19"
                      stroke={u.visualTheme.primaryHex}
                      strokeWidth={isSelected ? 3 : 1.8}
                    />
                    <circle
                      r={isSelected ? 48 : 38}
                      fill="none"
                      stroke={u.visualTheme.primaryHex}
                      strokeOpacity={isSelected ? 0.45 : 0.16}
                      strokeWidth="1"
                    />
                    <text
                      y="4"
                      textAnchor="middle"
                      fill="#FFFFFF"
                      fontSize="11"
                      fontWeight="600"
                      fontFamily="IBM Plex Mono, monospace"
                    >
                      {u.movieIds.length} Films
                    </text>
                    <text
                      y={isSelected ? 60 : 52}
                      textAnchor="middle"
                      fill="#F4F6FA"
                      fontSize="12.5"
                      fontWeight="600"
                      fontFamily="Cinzel, serif"
                    >
                      {u.name}
                    </text>
                    <text
                      y={isSelected ? 76 : 68}
                      textAnchor="middle"
                      fill="#8E9CB5"
                      fontSize="10.5"
                      fontFamily="IBM Plex Mono, monospace"
                    >
                      {u.designation}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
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
                    className="h-12 pl-2 pr-4 inline-flex items-center justify-center gap-2.5 rounded-lg bg-white/[0.06] border border-white/12 text-xs font-medium text-[#D5DDEB] hover:border-[#E2B76E]/60 hover:text-white transition-colors whitespace-nowrap cursor-pointer"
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
                    className={`px-3 py-2.5 rounded-lg text-left transition-colors border cursor-pointer ${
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
