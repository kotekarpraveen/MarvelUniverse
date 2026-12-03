import { useMemo, useState } from 'react';
import { ArrowRight, Calendar, Clock, Film, Users } from 'lucide-react';
import { getCharacterById, getMovieById } from '../../data';
import {
  INFINITY_STONES,
  INFINITY_STONE_BY_ID,
  type InfinityStoneData,
} from '../../data/infinityStones';
import { MoviePosterFrame } from '../ui/MoviePosterFrame';
import type { InfinityStoneId, Movie } from '../../types/multiverse';

interface MovieConnectionGraphProps {
  selectedStoneId: InfinityStoneId | null;
  onSelectStone: (stoneId: InfinityStoneId) => void;
  onOpenMovie: (movieId: string) => void;
  onOpenCharacter: (characterId: string) => void;
}

type OrderMode = 'release' | 'chronology';

interface AggregatedMovieNode {
  movie: Movie;
  stones: {
    stone: InfinityStoneData;
    roleLabel: string;
    connectionReason: string;
    depiction: 'on-screen' | 'off-screen' | 'mid-credits';
  }[];
}

export function MovieConnectionGraph({
  selectedStoneId,
  onSelectStone,
  onOpenMovie,
  onOpenCharacter,
}: MovieConnectionGraphProps) {
  const [filterStone, setFilterStone] = useState<'all' | InfinityStoneId>(
    selectedStoneId ?? 'all',
  );
  const [orderMode, setOrderMode] = useState<OrderMode>('release');

  const activeStones = useMemo(
    () =>
      filterStone === 'all'
        ? INFINITY_STONES
        : [INFINITY_STONE_BY_ID[filterStone]],
    [filterStone],
  );

  // Deduplicate MARVELVERSE movie records while preserving every stone's specific connection reason
  const movieNodes = useMemo<AggregatedMovieNode[]>(() => {
    const map = new Map<string, AggregatedMovieNode>();

    for (const stone of activeStones) {
      for (const conn of stone.movieConnections) {
        const movie = getMovieById(conn.movieId);
        if (!movie) continue;
        const existing = map.get(movie.id);
        const entry = {
          stone,
          roleLabel: conn.roleLabel,
          connectionReason: conn.connectionReason,
          depiction: conn.depiction,
        };
        if (existing) {
          existing.stones.push(entry);
        } else {
          map.set(movie.id, { movie, stones: [entry] });
        }
      }
    }

    const list = Array.from(map.values());
    if (orderMode === 'release') {
      list.sort((a, b) => a.movie.releaseDate.localeCompare(b.movie.releaseDate));
    } else {
      list.sort((a, b) => a.movie.chronologyOrder - b.movie.chronologyOrder);
    }
    return list;
  }, [activeStones, orderMode]);

  const featuredChainStone =
    filterStone === 'all' ? INFINITY_STONES[0] : INFINITY_STONE_BY_ID[filterStone];

  const featuredChainCharacters = featuredChainStone.connectedCharacterIds
    .slice(0, 4)
    .map((id) => getCharacterById(id))
    .filter((c): c is NonNullable<typeof c> => Boolean(c));

  return (
    <section
      id="infinity-movie-graph"
      aria-labelledby="movie-graph-heading"
      className="mx-auto max-w-[1320px] px-4 sm:px-8 py-14 sm:py-20 border-t border-white/10 space-y-10"
    >
      {/* Section Header & Controls */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-medium text-[#A8B3C7] tracking-wide">
            Verified MCU Continuity Graph · Zero Duplicate Film Records
          </p>
          <h2
            id="movie-graph-heading"
            className="font-display text-2xl sm:text-4xl font-semibold text-white tracking-wide text-balance-safe"
          >
            Movie Connection Explorer
          </h2>
          <p className="text-sm text-[#B8C4D8] leading-relaxed">
            Trace how each Infinity Stone, artifact container, key location, and hero links across MCU films. Toggle between theatrical release order and in-universe chronological order.
          </p>
        </div>

        {/* Order Mode Toggle */}
        <div
          role="group"
          aria-label="Timeline sort order"
          className="inline-flex items-center p-1 rounded-lg bg-[#0A1020] border border-white/10 self-start lg:self-auto"
        >
          <button
            type="button"
            onClick={() => setOrderMode('release')}
            className={`h-9 px-3.5 rounded-md text-xs font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              orderMode === 'release'
                ? 'bg-[#38BDF8] text-[#04060B] font-semibold'
                : 'text-[#A8B3C7] hover:text-white'
            }`}
          >
            <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
            <span>MCU Release Order</span>
          </button>
          <button
            type="button"
            onClick={() => setOrderMode('chronology')}
            className={`h-9 px-3.5 rounded-md text-xs font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              orderMode === 'chronology'
                ? 'bg-[#E2B76E] text-[#04060B] font-semibold'
                : 'text-[#A8B3C7] hover:text-white'
            }`}
          >
            <Clock className="w-3.5 h-3.5" aria-hidden="true" />
            <span>In-Universe Chronology</span>
          </button>
        </div>
      </div>

      {/* Stone Filter Bar */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setFilterStone('all')}
          className={`h-9 px-4 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            filterStone === 'all'
              ? 'bg-white/12 border-white/30 text-white'
              : 'bg-[#090F1E] border-white/10 text-[#A8B3C7] hover:text-white'
          }`}
        >
          All Six Stones ({movieNodes.length} Films)
        </button>

        {INFINITY_STONES.map((stone) => {
          const active = filterStone === stone.id;
          return (
            <button
              key={stone.id}
              type="button"
              onClick={() => setFilterStone(stone.id)}
              className={`h-9 px-3.5 rounded-lg text-xs font-medium border inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-white/12 border-white/35 text-white'
                  : 'bg-[#090F1E] border-white/10 text-[#A8B3C7] hover:text-white'
              }`}
            >
              <span
                aria-hidden="true"
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: stone.hex }}
              />
              <span>{stone.name}</span>
            </button>
          );
        })}
      </div>

      {/* Visual Relationship Chain Architecture (Stone -> Container -> Location -> Characters -> Films) */}
      <div className="p-6 rounded-xl bg-[#080D1B] border border-white/10 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs font-medium text-[#A8B3C7]">
            Active Artifact Lineage · {filterStone === 'all' ? 'Select any stone above to isolate its full chain' : featuredChainStone.name}
          </p>
          <button
            type="button"
            onClick={() => onSelectStone(featuredChainStone.id)}
            className="text-xs font-medium text-[#38BDF8] hover:text-[#7DD3FC] transition-colors cursor-pointer"
          >
            Inspect {featuredChainStone.name} in 3D
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-stretch">
          {/* Node 1: Stone */}
          <div className="p-4 rounded-lg bg-[#0D1426] border border-white/10 flex flex-col justify-between gap-2">
            <span className="text-[11px] text-[#94A3B8]">01. Singularity Stone</span>
            <div className="flex items-center gap-2.5">
              <span
                aria-hidden="true"
                className="w-3.5 h-3.5 rounded-full shrink-0"
                style={{
                  backgroundColor: featuredChainStone.hex,
                  boxShadow: `0 0 12px ${featuredChainStone.hex}`,
                }}
              />
              <span className="font-display text-base text-white">
                {featuredChainStone.name}
              </span>
            </div>
            <span className="text-xs text-[#A8B3C7]">
              Aspect: {featuredChainStone.aspect} · {featuredChainStone.colorName}
            </span>
          </div>

          {/* Node 2: Container & Vessel */}
          <div className="p-4 rounded-lg bg-[#0D1426] border border-white/10 flex flex-col justify-between gap-2">
            <span className="text-[11px] text-[#94A3B8]">02. Artifact / Container</span>
            <p className="text-sm font-semibold text-white">
              {featuredChainStone.container}
            </p>
            <span className="text-xs text-[#A8B3C7]">
              {featuredChainStone.secondaryVessel
                ? `Later: ${featuredChainStone.secondaryVessel}`
                : `Gauntlet: ${featuredChainStone.gauntletSlotName}`}
            </span>
          </div>

          {/* Node 3: Key Locations */}
          <div className="p-4 rounded-lg bg-[#0D1426] border border-white/10 flex flex-col justify-between gap-2">
            <span className="text-[11px] text-[#94A3B8]">03. Primary Locations</span>
            <p className="text-xs sm:text-sm font-medium text-[#E2E8F0] leading-snug">
              {featuredChainStone.primaryLocation}
            </p>
            <span className="text-xs text-[#A8B3C7]">
              {featuredChainStone.timeline.length} Recorded Transitions
            </span>
          </div>

          {/* Node 4: Linked Characters */}
          <div className="p-4 rounded-lg bg-[#0D1426] border border-white/10 flex flex-col justify-between gap-2">
            <span className="text-[11px] text-[#94A3B8] inline-flex items-center gap-1">
              <Users className="w-3 h-3" aria-hidden="true" />
              <span>04. Key Figures</span>
            </span>
            <div className="flex flex-wrap gap-1.5">
              {featuredChainCharacters.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => onOpenCharacter(c.id)}
                  className="text-xs text-[#38BDF8] hover:text-white underline underline-offset-2 cursor-pointer"
                >
                  {c.name}
                </button>
              ))}
            </div>
            <span className="text-xs text-[#A8B3C7]">
              Click any character to open profile
            </span>
          </div>
        </div>
      </div>

      {/* Connected MCU Film Sequence List */}
      <div className="space-y-4">
        {movieNodes.map(({ movie, stones }, index) => (
          <article
            key={movie.id}
            className="rounded-xl bg-[#090F1E] border border-white/10 hover:border-white/25 transition-colors p-4 sm:p-5 flex flex-col sm:flex-row gap-5 items-start"
          >
            {/* Index + Poster */}
            <div className="flex items-start gap-4 shrink-0">
              <span className="font-mono-tabular text-xs text-[#94A3B8] pt-1 w-6">
                {String(index + 1).padStart(2, '0')}
              </span>
              <button
                type="button"
                onClick={() => onOpenMovie(movie.id)}
                className="w-20 sm:w-24 shrink-0 cursor-pointer"
                aria-label={`Open ${movie.title}`}
              >
                <MoviePosterFrame movie={movie} size="xs" enableAudioPreview />
              </button>
            </div>

            {/* Movie Continuity Details */}
            <div className="min-w-0 flex-1 space-y-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <p className="text-xs text-[#A8B3C7] font-mono-tabular">
                    {orderMode === 'release'
                      ? `Released ${movie.releaseDate} · ${movie.phaseLabel}`
                      : `${movie.chronologyEra} · Released ${movie.releaseYear}`}
                  </p>
                  <button
                    type="button"
                    onClick={() => onOpenMovie(movie.id)}
                    className="font-display text-lg sm:text-xl text-white hover:text-[#38BDF8] transition-colors text-left cursor-pointer mt-0.5 inline-flex items-center gap-2"
                  >
                    <span>{movie.title}</span>
                    <ArrowRight className="w-4 h-4 text-[#A8B3C7]" aria-hidden="true" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => onOpenMovie(movie.id)}
                  className="text-xs font-medium text-[#38BDF8] hover:text-[#7DD3FC] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  <Film className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Open Movie Page</span>
                </button>
              </div>

              {/* Exact Stone Connections for this Movie */}
              <div className="space-y-2.5 pt-2 border-t border-white/8">
                {stones.map((entry) => (
                  <div
                    key={`${movie.id}-${entry.stone.id}`}
                    className="flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-3 text-xs sm:text-sm"
                  >
                    <button
                      type="button"
                      onClick={() => onSelectStone(entry.stone.id)}
                      className="inline-flex items-center gap-2 font-semibold text-white hover:underline underline-offset-2 shrink-0 cursor-pointer"
                    >
                      <span
                        aria-hidden="true"
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: entry.stone.hex }}
                      />
                      <span>{entry.stone.name}</span>
                    </button>
                    <span className="text-[#E2B76E] text-xs shrink-0">
                      {entry.roleLabel}
                      {entry.depiction === 'off-screen'
                        ? ' (Off-Screen Reference)'
                        : entry.depiction === 'mid-credits'
                          ? ' (Mid-Credits)'
                          : ''}
                    </span>
                    <p className="text-[#B8C4D8] text-xs sm:text-sm leading-relaxed">
                      {entry.connectionReason}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
