import { useState } from 'react';
import { ArrowRight, ExternalLink, GitBranch, Info, Sparkles } from 'lucide-react';
import {
  MCU_RELEASE_YEAR_RANGE,
  MCU_THEATRICAL_COUNT,
  MOVIE_BY_ID,
  UNIVERSE_BY_ID,
} from '../../data';
import {
  CONTINUITY_BRANCH_BY_ID,
  CONTINUITY_BRANCHES,
  MULTIVERSE_CROSSOVER_BRIDGES,
  PRIMARY_SIX_BRANCH_IDS,
  type ContinuityBranchId,
} from '../../data/watchGuides';
import { MoviePosterFrame } from '../ui/MoviePosterFrame';
import { portalVars } from '../../utils/portalStyle';
import type { EnvironmentPresetId, Movie } from '../../types/multiverse';

interface VisualMultiverseMapProps {
  initialBranchId?: ContinuityBranchId;
  onOpenMovie: (movieId: string) => void;
  onOpenUniverse: (universeId: string) => void;
  onFocusBranchEnvironment?: (branchIndex: number, preset: EnvironmentPresetId) => void;
}

const SVG_BRANCH_LAYOUT: {
  id: ContinuityBranchId;
  y: number;
  startX: number;
  endX: number;
  nodeX: number;
  label: string;
  sublabel: string;
  color: string;
  isMcu?: boolean;
}[] = [
  {
    id: 'fox-xmen',
    y: 66,
    startX: 110,
    endX: 980,
    nodeX: 350,
    label: 'Fox X-Men / Wolverine / Deadpool',
    sublabel: 'Earth-10005 · 13 Fox Films · Separate Continuity',
    color: '#E2B76E',
  },
  {
    id: 'fox-fantastic-four',
    y: 146,
    startX: 250,
    endX: 980,
    nodeX: 465,
    label: 'Fox Fantastic Four (2005/2007 & 2015)',
    sublabel: 'Earth-121698 & 15866 · 3 Films · Separate from MCU First Steps',
    color: '#A855F7',
  },
  {
    id: 'mcu-main',
    y: 250,
    startX: 60,
    endX: 1020,
    nodeX: 270,
    label: 'MCU Sacred Timeline (Main Spine)',
    sublabel: `Earth-616 / Earth-199999 · ${MCU_THEATRICAL_COUNT} Official Marvel Studios Films (${MCU_RELEASE_YEAR_RANGE})`,
    color: '#38BDF8',
    isMcu: true,
  },
  {
    id: 'raimi-spiderman',
    y: 344,
    startX: 150,
    endX: 920,
    nodeX: 380,
    label: 'Sam Raimi Spider-Man Universe',
    sublabel: 'Earth-96283 · 3 Films (2002–2007) · Separate Continuity',
    color: '#E11D48',
  },
  {
    id: 'webb-spiderman',
    y: 416,
    startX: 330,
    endX: 920,
    nodeX: 525,
    label: 'The Amazing Spider-Man Universe',
    sublabel: 'Earth-120703 · 2 Films (2012–2014) · Separate Continuity',
    color: '#FB7185',
  },
  {
    id: 'sony-ssu',
    y: 486,
    startX: 470,
    endX: 980,
    nodeX: 675,
    label: 'Sony Spider-Man / Venom Universe (SSU)',
    sublabel: 'Earth-688 · 6 Films (2018–2024) · Separate Continuity',
    color: '#818CF8',
  },
];

const SVG_BRIDGES: {
  bridgeId: string;
  x: number;
  y1: number;
  y2: number;
  label: string;
  labelY: number;
  color: string;
  branchNote?: string;
}[] = [
  {
    bridgeId: 'bridge-no-way-home',
    x: 685,
    y1: 250,
    y2: 486,
    label: 'No Way Home (2021)',
    labelY: 298,
    color: '#FB7185',
  },
  {
    bridgeId: 'bridge-multiverse-of-madness',
    x: 755,
    y1: 186,
    y2: 250,
    label: 'Multiverse of Madness (2022)',
    labelY: 214,
    color: '#C084FC',
    branchNote: 'Earth-838 (Alt. Reality)',
  },
  {
    bridgeId: 'bridge-the-marvels',
    x: 860,
    y1: 66,
    y2: 250,
    label: 'The Marvels (2023)',
    labelY: 108,
    color: '#7DD3FC',
  },
  {
    bridgeId: 'bridge-deadpool-wolverine',
    x: 960,
    y1: 66,
    y2: 250,
    label: 'Deadpool & Wolverine (2024)',
    labelY: 162,
    color: '#E2B76E',
  },
];

export function VisualMultiverseMap({
  initialBranchId = 'mcu-main',
  onOpenMovie,
  onOpenUniverse,
  onFocusBranchEnvironment,
}: VisualMultiverseMapProps) {
  const [selectedBranchId, setSelectedBranchId] =
    useState<ContinuityBranchId>(initialBranchId);
  const [selectedBridgeId, setSelectedBridgeId] = useState<string>(
    MULTIVERSE_CROSSOVER_BRIDGES[0].id,
  );
  const [showArchiveBranches, setShowArchiveBranches] = useState(false);

  const activeBranch = CONTINUITY_BRANCH_BY_ID[selectedBranchId];
  const activeBridge =
    MULTIVERSE_CROSSOVER_BRIDGES.find((b) => b.id === selectedBridgeId) ??
    MULTIVERSE_CROSSOVER_BRIDGES[0];

  const activeBranchMovies: Movie[] = activeBranch.movieIds
    .map((id) => MOVIE_BY_ID[id])
    .filter((m): m is Movie => Boolean(m));

  const handleSelectBranch = (id: ContinuityBranchId, idx: number) => {
    setSelectedBranchId(id);
    const branch = CONTINUITY_BRANCH_BY_ID[id];
    const universe = UNIVERSE_BY_ID[branch.linkedUniverseId];
    if (universe && onFocusBranchEnvironment) {
      onFocusBranchEnvironment(idx % 6, universe.visualTheme.environment);
    }
  };

  const primaryBranches = PRIMARY_SIX_BRANCH_IDS.map(
    (id) => CONTINUITY_BRANCH_BY_ID[id],
  );
  const archiveBranches = CONTINUITY_BRANCHES.filter(
    (b) => !PRIMARY_SIX_BRANCH_IDS.includes(b.id),
  );

  return (
    <div className="space-y-8">
      {/* Explicit Canon Separation Principle Banner */}
      <div className="rounded-xl bg-[#070C18]/94 border border-white/12 p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5 max-w-3xl">
          <div className="flex flex-wrap items-center gap-x-2 text-xs text-[#38BDF8] font-medium">
            <GitBranch className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Official Canon Structure</span>
            <span aria-hidden="true">·</span>
            <span className="text-[#A8B3C7]">Separate Studio Continuities, Not One Timeline</span>
          </div>
          <h2 className="font-display text-xl sm:text-2xl font-semibold text-white tracking-wide">
            Visual Multiverse Branch Map
          </h2>
          <p className="text-sm text-[#C1CCDF] leading-relaxed">
            Marvel theatrical films were produced across separate studio continuities—MCU, Fox X-Men, Sam Raimi Spider-Man, Amazing Spider-Man, Fox Fantastic Four, and Sony Venom (SSU). They run on parallel tracks and intersect only during specific on-screen multiverse crossovers.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[#A8B3C7] shrink-0">
          <span className="inline-flex items-center gap-2">
            <span className="w-6 h-[3px] bg-[#38BDF8] inline-block" aria-hidden="true" />
            <span>Main MCU Spine</span>
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="w-6 h-[2px] bg-[#E2B76E] inline-block" aria-hidden="true" />
            <span>Separate Reality Branch</span>
          </span>
          <span className="inline-flex items-center gap-2">
            <span
              className="w-6 h-0 border-t-2 border-dashed border-white/70 inline-block"
              aria-hidden="true"
            />
            <span>Verified Crossover Bridge</span>
          </span>
        </div>
      </div>

      {/* Desktop Interactive SVG Branching Map */}
      <div className="hidden md:block rounded-2xl bg-[#060B16]/95 border border-white/12 p-5 lg:p-7">
        <div className="flex items-center justify-between gap-4 mb-3 text-xs text-[#8B98B0]">
          <span>Click any universe branch or dashed crossover bridge to inspect its films and canon boundaries.</span>
          <span className="font-mono-tabular">6 Core Film Continuities · 4 Verified On-Screen Bridges</span>
        </div>

        <div className="w-full overflow-x-auto">
          <svg
            viewBox="0 0 1080 530"
            className="w-full min-w-[820px] h-auto"
            role="img"
            aria-label="Visual Multiverse Map showing the MCU Sacred Timeline and five separate non-MCU Marvel film continuities connected by verified crossover bridges"
          >
            {/* Subtle era guide verticals */}
            {[
              { x: 110, label: '2000' },
              { x: 270, label: '2008 · MCU Launch' },
              { x: 470, label: '2014' },
              { x: 685, label: '2021 · Multiverse Opens' },
              { x: 940, label: '2024–2025' },
            ].map((tick) => (
              <g key={tick.label}>
                <line
                  x1={tick.x}
                  y1={24}
                  x2={tick.x}
                  y2={504}
                  stroke="rgba(255,255,255,0.06)"
                  strokeWidth="1"
                />
                <text
                  x={tick.x}
                  y={16}
                  textAnchor="middle"
                  fill="#6E7C94"
                  fontSize="10.5"
                  fontFamily="IBM Plex Mono, monospace"
                >
                  {tick.label}
                </text>
              </g>
            ))}

            {/* Verified Crossover Bridges (Dashed Vertical Links) */}
            {SVG_BRIDGES.map((bridge) => {
              const active = bridge.bridgeId === selectedBridgeId;
              return (
                <g
                  key={bridge.bridgeId}
                  className="cursor-pointer"
                  onClick={() => setSelectedBridgeId(bridge.bridgeId)}
                >
                  <line
                    x1={bridge.x}
                    y1={bridge.y1}
                    x2={bridge.x}
                    y2={bridge.y2}
                    stroke={bridge.color}
                    strokeOpacity={active ? 0.95 : 0.45}
                    strokeWidth={active ? 2.6 : 1.6}
                    strokeDasharray="5 5"
                  />
                  <circle
                    cx={bridge.x}
                    cy={250}
                    r={active ? 6.5 : 4.5}
                    fill={bridge.color}
                    stroke="#04060B"
                    strokeWidth="2"
                  />
                  {bridge.branchNote && (
                    <>
                      <circle
                        cx={bridge.x}
                        cy={bridge.y1}
                        r={active ? 5.5 : 4}
                        fill="#060B16"
                        stroke={bridge.color}
                        strokeWidth="2"
                      />
                      <text
                        x={bridge.x}
                        y={bridge.y1 - 9}
                        textAnchor="middle"
                        fill={bridge.color}
                        fontSize="9"
                        fontFamily="IBM Plex Mono, monospace"
                      >
                        {bridge.branchNote}
                      </text>
                    </>
                  )}
                  <rect
                    x={bridge.x - 74}
                    y={bridge.labelY - 11}
                    width={148}
                    height={20}
                    rx={4}
                    fill={active ? '#0D172B' : '#060B16'}
                    stroke={bridge.color}
                    strokeOpacity={active ? 0.85 : 0.35}
                    strokeWidth="1"
                  />
                  <text
                    x={bridge.x}
                    y={bridge.labelY + 2.5}
                    textAnchor="middle"
                    fill={active ? '#FFFFFF' : '#CBD5E1'}
                    fontSize="9.5"
                    fontWeight={active ? '600' : '500'}
                    fontFamily="Plus Jakarta Sans, sans-serif"
                  >
                    {bridge.label}
                  </text>
                </g>
              );
            })}

            {/* Six Distinct Parallel Continuity Tracks */}
            {SVG_BRANCH_LAYOUT.map((track, idx) => {
              const selected = track.id === selectedBranchId;
              return (
                <g
                  key={track.id}
                  className="cursor-pointer"
                  onClick={() => handleSelectBranch(track.id, idx)}
                >
                  {/* Wide invisible click hit target */}
                  <line
                    x1={track.startX}
                    y1={track.y}
                    x2={track.endX}
                    y2={track.y}
                    stroke="transparent"
                    strokeWidth="28"
                  />
                  {/* Visible Continuity Track */}
                  <line
                    x1={track.startX}
                    y1={track.y}
                    x2={track.endX}
                    y2={track.y}
                    stroke={track.color}
                    strokeOpacity={selected ? 1 : track.isMcu ? 0.85 : 0.48}
                    strokeWidth={track.isMcu ? (selected ? 5 : 4) : selected ? 3.5 : 2}
                    strokeLinecap="round"
                  />
                  {/* Continuity Origin Node */}
                  <circle
                    cx={track.nodeX}
                    cy={track.y}
                    r={selected ? 11 : track.isMcu ? 9 : 7}
                    fill="#04060B"
                    stroke={track.color}
                    strokeWidth={selected ? 3.2 : 2.2}
                  />
                  {selected && (
                    <circle
                      cx={track.nodeX}
                      cy={track.y}
                      r={16}
                      fill="none"
                      stroke={track.color}
                      strokeOpacity="0.4"
                      strokeWidth="1.2"
                    />
                  )}
                  {/* Clean Label Positioned Left/Above Node */}
                  <text
                    x={track.nodeX}
                    y={track.y - (selected ? 20 : 15)}
                    textAnchor="middle"
                    fill={selected ? '#FFFFFF' : '#E2E8F5'}
                    fontSize={track.isMcu ? '12.5' : '11.5'}
                    fontWeight={selected || track.isMcu ? '700' : '600'}
                    fontFamily="Plus Jakarta Sans, sans-serif"
                  >
                    {track.label}
                  </text>
                  <text
                    x={track.nodeX}
                    y={track.y + (selected ? 25 : 20)}
                    textAnchor="middle"
                    fill={selected ? track.color : '#8B98B0'}
                    fontSize="10"
                    fontFamily="IBM Plex Mono, monospace"
                  >
                    {track.sublabel}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      {/* Mobile Visual Multiverse Branch Diagram (Vertical Spine + Separate Reality Tracks) */}
      <div className="md:hidden rounded-2xl bg-[#060B16]/95 border border-white/12 p-4 space-y-3">
        <div className="flex items-center justify-between text-[11px] text-[#8B98B0]">
          <span>Visual Continuity Branches</span>
          <span className="font-mono-tabular">Tap any branch</span>
        </div>
        <div className="relative pl-5 space-y-2.5">
          {/* Vertical Multiverse Axis */}
          <div
            className="absolute left-2 top-3 bottom-3 w-[2px] bg-gradient-to-b from-[#38BDF8] via-[#A855F7]/70 to-[#818CF8]/50"
            aria-hidden="true"
          />
          {primaryBranches.map((branch, idx) => {
            const active = branch.id === selectedBranchId;
            return (
              <button
                key={branch.id}
                type="button"
                onClick={() => handleSelectBranch(branch.id, idx)}
                className={`relative w-full text-left rounded-lg px-3 py-2.5 border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#0D172B] border-[#38BDF8]/70'
                    : 'bg-[#080E1C]/90 border-white/10'
                }`}
              >
                <span
                  className="absolute -left-[15px] top-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full border-2 border-[#060B16]"
                  style={{ backgroundColor: branch.accentHex }}
                  aria-hidden="true"
                />
                <div className="flex items-center justify-between gap-2 text-[11px] font-mono-tabular">
                  <span style={{ color: branch.accentHex }}>
                    {branch.isMcuCanon ? 'MCU Main Spine' : 'Separate Branch'} · {branch.designation}
                  </span>
                  <span className="text-[#8B98B0]">{branch.movieIds.length} films</span>
                </div>
                <div className="font-display text-sm font-semibold text-white mt-0.5">
                  {branch.shortName}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Touch-Friendly Continuity Branch Selector (Always Visible on Mobile, Quick Switcher on Desktop) */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-xs font-medium tracking-[0.16em] uppercase text-[#A8B3C7]">
            Inspect a Continuity Branch
          </h3>
          <button
            type="button"
            onClick={() => setShowArchiveBranches((v) => !v)}
            className="text-xs text-[#38BDF8] hover:text-[#7DD3FC] transition-colors cursor-pointer"
          >
            {showArchiveBranches
              ? 'Hide Animated & Independent Archive'
              : 'Show Animated Spider-Verse & Independent Films (+2 branches)'}
          </button>
        </div>

        <div
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3"
          role="tablist"
          aria-label="Select Marvel film continuity branch"
        >
          {[...primaryBranches, ...(showArchiveBranches ? archiveBranches : [])].map(
            (branch, idx) => {
              const active = branch.id === selectedBranchId;
              return (
                <button
                  key={branch.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => handleSelectBranch(branch.id, idx)}
                  style={portalVars(branch.accentHex, '#38BDF8')}
                  className={`portal-realm-card p-4 rounded-xl text-left border cursor-pointer ${
                    active
                      ? 'bg-[#0C1528]/95 border-[#38BDF8]/65 text-white'
                      : 'bg-[#070C18]/90 border-white/10 text-[#C1CCDF] hover:text-white'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] font-mono-tabular">
                    <span style={{ color: branch.accentHex }}>{branch.designation}</span>
                    <span className="text-[#8B98B0]">{branch.movieIds.length} films</span>
                  </div>
                  <div className="font-display text-base font-semibold text-white mt-1">
                    {branch.name}
                  </div>
                  <div className="text-xs text-[#9AA8C0] mt-1">
                    {branch.canonLabel} · {branch.studioLabel}
                  </div>
                </button>
              );
            },
          )}
        </div>
      </div>

      {/* Selected Continuity Detail + Film Strip */}
      <div className="rounded-2xl bg-[#070C18]/94 border border-white/12 p-5 sm:p-7 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4 border-b border-white/10 pb-5">
          <div className="space-y-2 max-w-3xl">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-mono-tabular">
              <span style={{ color: activeBranch.accentHex }}>{activeBranch.designation}</span>
              <span className="text-[#6E7C94]" aria-hidden="true">·</span>
              <span className="text-white font-medium">{activeBranch.canonLabel}</span>
              <span className="text-[#6E7C94]" aria-hidden="true">·</span>
              <span className="text-[#A8B3C7]">{activeBranch.span}</span>
            </div>
            <h3 className="font-display text-2xl font-semibold text-white">
              {activeBranch.name}
            </h3>
            <p className="text-sm text-[#D5DDEB] leading-relaxed">
              {activeBranch.summary}
            </p>
            <p className="text-xs text-[#9AA8C0] leading-relaxed flex items-start gap-2 pt-1">
              <Info className="w-3.5 h-3.5 text-[#E2B76E] shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                <strong className="text-[#E2E8F5] font-medium">Official Canon Boundary:</strong>{' '}
                {activeBranch.canonBoundaryNote}
              </span>
            </p>
          </div>

          <button
            type="button"
            onClick={() => onOpenUniverse(activeBranch.linkedUniverseId)}
            className="h-10 px-4 rounded-lg bg-[#38BDF8] hover:bg-[#7DD3FC] text-[#04060B] font-semibold text-xs inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer transition-colors self-start"
          >
            <span>Open Reality Hub</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>

        {/* Films inside this separate continuity */}
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2 text-xs text-[#A8B3C7]">
            <span>
              Films inside <strong className="text-white">{activeBranch.shortName}</strong> ({activeBranchMovies.length})
            </span>
            <span className="font-mono-tabular text-[#8B98B0]">Release order within this continuity</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3.5">
            {activeBranchMovies.map((movie) => (
              <button
                key={movie.id}
                type="button"
                onClick={() => onOpenMovie(movie.id)}
                style={portalVars(
                  movie.visualExperience.primaryHex,
                  movie.visualExperience.accentHex,
                )}
                className="portal-realm-card group rounded-xl bg-[#0B1222]/90 border border-white/10 p-2.5 text-left cursor-pointer flex flex-col gap-2"
              >
                <MoviePosterFrame movie={movie} size="xs" showLicenseFooter={false} />
                <div className="min-w-0">
                  <div className="text-[11px] font-mono-tabular text-[#8B98B0]">
                    {movie.releaseYear} · {movie.phaseLabel}
                  </div>
                  <div className="text-xs font-semibold text-white group-hover:text-[#38BDF8] transition-colors line-clamp-2 mt-0.5">
                    {movie.title}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Verified On-Screen Multiverse Crossovers Inspector */}
      <div className="rounded-2xl bg-[#070C18]/94 border border-white/12 p-5 sm:p-7 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 border-b border-white/10 pb-4">
          <div>
            <p className="text-xs text-[#E2B76E] font-medium flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Verified On-Screen Connections · Official Canon</span>
            </p>
            <h3 className="font-display text-xl sm:text-2xl font-semibold text-white mt-1">
              How Separate Continuities Connect
            </h3>
          </div>
          <p className="text-xs text-[#9AA8C0] max-w-md">
            Only verified, already-released on-screen multiverse crossovers are mapped below—no fan theories or unconfirmed rumours.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {MULTIVERSE_CROSSOVER_BRIDGES.map((bridge) => {
            const active = bridge.id === activeBridge.id;
            return (
              <button
                key={bridge.id}
                type="button"
                onClick={() => setSelectedBridgeId(bridge.id)}
                style={portalVars('#E2B76E', '#38BDF8')}
                className={`portal-realm-card p-3.5 rounded-xl border text-left cursor-pointer ${
                  active
                    ? 'bg-[#0D172B] border-[#E2B76E]/70 text-white'
                    : 'bg-white/[0.03] border-white/10 text-[#C1CCDF]'
                }`}
              >
                <div className="text-[11px] font-mono-tabular text-[#E2B76E]">
                  {bridge.year} · {bridge.bridgeLabel}
                </div>
                <div className="font-display text-sm font-semibold text-white mt-1">
                  {bridge.title}
                </div>
                <div className="text-xs text-[#9AA8C0] mt-1">
                  Bridges {bridge.toBranchIds.length + 1} realities
                </div>
              </button>
            );
          })}
        </div>

        {/* Active Crossover Bridge Detail */}
        {(() => {
          const bridgeMovie = MOVIE_BY_ID[activeBridge.movieId];
          const targetNames = activeBridge.toBranchIds.map(
            (id) => CONTINUITY_BRANCH_BY_ID[id]?.shortName ?? id,
          );
          return (
            <div className="rounded-xl bg-[#0B1222]/90 border border-white/10 p-4 sm:p-5 flex flex-col sm:flex-row gap-5 items-start">
              {bridgeMovie && (
                <button
                  type="button"
                  onClick={() => onOpenMovie(bridgeMovie.id)}
                  className="w-24 shrink-0 cursor-pointer"
                  aria-label={`Open ${bridgeMovie.title}`}
                >
                  <MoviePosterFrame
                    movie={bridgeMovie}
                    size="xs"
                    showLicenseFooter={false}
                  />
                </button>
              )}
              <div className="space-y-2 min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#A8B3C7]">
                  <span className="text-[#E2B76E] font-medium">{activeBridge.canonBasis}</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    MCU ({CONTINUITY_BRANCH_BY_ID[activeBridge.fromBranchId].designation}) ↔{' '}
                    {targetNames.length > 0
                      ? targetNames.join(' · ')
                      : 'Earth-838 (MCU-Introduced Alternate Universe)'}
                  </span>
                </div>
                <h4 className="font-display text-lg font-semibold text-white">
                  {activeBridge.title} ({activeBridge.year}) — {activeBridge.bridgeLabel}
                </h4>
                <p className="text-sm text-[#D5DDEB] leading-relaxed">
                  {activeBridge.explanation}
                </p>
                {bridgeMovie && (
                  <button
                    type="button"
                    onClick={() => onOpenMovie(bridgeMovie.id)}
                    className="mt-1 inline-flex items-center gap-1.5 text-xs font-medium text-[#38BDF8] hover:text-[#7DD3FC] cursor-pointer transition-colors"
                  >
                    <span>Open {bridgeMovie.title} Film Guide</span>
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>
          );
        })()}
      </div>
    </div>
  );
}
