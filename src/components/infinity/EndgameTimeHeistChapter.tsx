import { useState } from 'react';
import { ArrowRight, Film, GitBranch, ShieldCheck } from 'lucide-react';
import { getCharacterById, getMovieById } from '../../data';
import {
  ENDGAME_TIMELINE_CHAPTERS,
  INFINITY_STONE_BY_ID,
  TIME_HEIST_MISSIONS,
} from '../../data/infinityStones';
import { MoviePosterFrame } from '../ui/MoviePosterFrame';
import type { InfinityStoneId } from '../../types/multiverse';

interface EndgameTimeHeistChapterProps {
  onSelectStone: (stoneId: InfinityStoneId) => void;
  onOpenMovie: (movieId: string) => void;
  onOpenCharacter: (characterId: string) => void;
}

export function EndgameTimeHeistChapter({
  onSelectStone,
  onOpenMovie,
  onOpenCharacter,
}: EndgameTimeHeistChapterProps) {
  const [activeMissionId, setActiveMissionId] = useState<string>(
    TIME_HEIST_MISSIONS[0].id,
  );

  const activeMission =
    TIME_HEIST_MISSIONS.find((m) => m.id === activeMissionId) ??
    TIME_HEIST_MISSIONS[0];
  const endgameMovie = getMovieById('avengers-endgame-2019');

  return (
    <section
      id="endgame-time-heist"
      aria-labelledby="endgame-chapter-heading"
      className="mx-auto max-w-[1320px] px-4 sm:px-8 py-14 sm:py-20 border-t border-white/10 space-y-12"
    >
      {/* Chapter Intro */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-8 space-y-3">
          <p className="text-xs font-medium text-[#E2B76E] tracking-wide">
            After the Snap · Avengers: Endgame (2019) Continuity
          </p>
          <h2
            id="endgame-chapter-heading"
            className="font-display text-2xl sm:text-4xl font-semibold text-white tracking-wide text-balance-safe"
          >
            Endgame & The Time Heist
          </h2>
          <p className="text-sm sm:text-base text-[#B8C4D8] leading-relaxed max-w-3xl">
            In MCU continuity, the Avengers never undo 2018 by rewriting the past. Because Thanos reduced Earth-199999’s original Infinity Stones to atoms on The Garden, the team travels through the Quantum Realm to borrow alternate-timeline versions of all six stones, restore half the universe in 2023, and return every stone to the exact moment it was taken.
          </p>
        </div>

        {endgameMovie && (
          <div className="lg:col-span-4 flex items-center gap-4 p-4 rounded-xl bg-[#090F1E] border border-white/10">
            <button
              type="button"
              onClick={() => onOpenMovie(endgameMovie.id)}
              className="w-20 shrink-0 cursor-pointer"
              aria-label="Open Avengers: Endgame detail page"
            >
              <MoviePosterFrame movie={endgameMovie} size="xs" enableAudioPreview />
            </button>
            <div className="min-w-0 space-y-1.5">
              <p className="text-xs text-[#A8B3C7] font-mono-tabular">
                {endgameMovie.releaseYear} · {endgameMovie.chronologyEra}
              </p>
              <p className="font-display text-base text-white">
                {endgameMovie.title}
              </p>
              <button
                type="button"
                onClick={() => onOpenMovie(endgameMovie.id)}
                className="text-xs font-medium text-[#38BDF8] hover:text-[#7DD3FC] inline-flex items-center gap-1 cursor-pointer"
              >
                <Film className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Open Film Dossier</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Prime Timeline vs Branched Alternate Timelines Comparison */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="p-6 rounded-xl bg-[#090F1E] border border-white/10 space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#38BDF8]">
            <ShieldCheck className="w-4 h-4" aria-hidden="true" />
            <span>Prime MCU Timeline (Earth-199999)</span>
          </div>
          <h3 className="font-display text-lg text-white">
            The Original Stones Remain Destroyed
          </h3>
          <p className="text-sm text-[#B8C4D8] leading-relaxed">
            Weeks after the 2018 Snap, Prime Thanos uses the Infinity Stones to destroy the stones themselves on The Garden. Those six native stones are gone permanently—the 2018 Snap and the five-year Blip remain permanent history on Earth-199999.
          </p>
        </div>

        <div className="p-6 rounded-xl bg-[#090F1E] border border-[#E2B76E]/25 space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#E2B76E]">
            <GitBranch className="w-4 h-4" aria-hidden="true" />
            <span>Alternate Branched Timelines (Time Heist)</span>
          </div>
          <h3 className="font-display text-lg text-white">
            Borrowed Stones Create Branches Until Returned
          </h3>
          <p className="text-sm text-[#B8C4D8] leading-relaxed">
            Entering the past through the Quantum Realm does not alter the travelers’ own timeline. Removing a stone splits off a new alternate branch—which is why Bruce Banner pledges to the Ancient One that Steve Rogers will return every stone to the exact instant it left.
          </p>
        </div>
      </div>

      {/* Interactive 4-Mission Time Heist Explorer */}
      <div className="p-6 sm:p-8 rounded-xl bg-[#080D1B] border border-white/10 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="font-display text-xl text-white tracking-wide">
              The 2023 Time Heist Retrieval Missions
            </h3>
            <p className="text-xs sm:text-sm text-[#A8B3C7] mt-1">
              Select a Quantum Realm destination to inspect the team, borrowed stones, and timeline branch consequences.
            </p>
          </div>
        </div>

        <div
          role="tablist"
          aria-label="Time Heist destinations"
          className="grid grid-cols-2 lg:grid-cols-4 gap-3"
        >
          {TIME_HEIST_MISSIONS.map((mission) => {
            const active = mission.id === activeMission.id;
            return (
              <button
                key={mission.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveMissionId(mission.id)}
                className={`p-3.5 rounded-lg border text-left transition-colors cursor-pointer ${
                  active
                    ? 'bg-white/10 border-[#E2B76E]/60 text-white'
                    : 'bg-[#0C1324] border-white/10 text-[#A8B3C7] hover:text-white hover:border-white/25'
                }`}
              >
                <p className="font-mono-tabular text-xs text-[#E2B76E]">
                  Alternate {mission.targetYear}
                </p>
                <p className="text-sm font-semibold mt-1 truncate">
                  {mission.targetLocation.replace(/^Alternate /, '')}
                </p>
                <div className="flex items-center gap-1.5 mt-2">
                  {mission.stonesTargeted.map((sId) => (
                    <span
                      key={sId}
                      aria-hidden="true"
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ backgroundColor: INFINITY_STONE_BY_ID[sId].hex }}
                    />
                  ))}
                  <span className="text-[11px] text-[#94A3B8] ml-1">
                    {mission.stonesTargeted.map((sId) => INFINITY_STONE_BY_ID[sId].aspect).join(' · ')}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Active Mission Detail */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-4 border-t border-white/10">
          <div className="lg:col-span-8 space-y-3">
            <p className="text-xs font-mono-tabular text-[#A8B3C7]">
              Destination: {activeMission.targetLocation} · Strike Team: {activeMission.teamLabel}
            </p>
            <p className="text-sm sm:text-base text-[#E2E8F0] leading-relaxed">
              {activeMission.outcomeSummary}
            </p>
            <p className="text-xs sm:text-sm text-[#FDE68A] leading-relaxed">
              Timeline Branch Note: {activeMission.branchNote}
            </p>
          </div>

          <div className="lg:col-span-4 space-y-4">
            <div className="space-y-2">
              <p className="text-xs font-medium text-[#A8B3C7]">
                Stones Retrieved
              </p>
              <div className="flex flex-wrap gap-2">
                {activeMission.stonesTargeted.map((sId) => {
                  const stone = INFINITY_STONE_BY_ID[sId];
                  return (
                    <button
                      key={sId}
                      type="button"
                      onClick={() => onSelectStone(sId)}
                      className="h-9 px-3 rounded-lg bg-[#0D1426] border border-white/12 hover:border-white/30 text-xs font-medium text-white inline-flex items-center gap-2 transition-colors cursor-pointer"
                    >
                      <span
                        aria-hidden="true"
                        className="w-2.5 h-2.5 rounded-full"
                        style={{ backgroundColor: stone.hex }}
                      />
                      <span>{stone.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {activeMission.characterIds.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-medium text-[#A8B3C7]">
                  Mission Avengers
                </p>
                <div className="flex flex-wrap gap-2">
                  {activeMission.characterIds.map((cid) => {
                    const char = getCharacterById(cid);
                    if (!char) return null;
                    return (
                      <button
                        key={cid}
                        type="button"
                        onClick={() => onOpenCharacter(cid)}
                        className="text-xs text-[#38BDF8] hover:text-white underline underline-offset-2 cursor-pointer"
                      >
                        {char.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Four-Stage Endgame Narrative Arc */}
      <ol className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {ENDGAME_TIMELINE_CHAPTERS.map((chapter, idx) => (
          <li
            key={chapter.id}
            className="p-6 rounded-xl bg-[#090F1E] border border-white/10 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#A8B3C7]">
              <span className="font-mono-tabular">
                0{idx + 1}. {chapter.eraLabel}
              </span>
              <span
                className={
                  chapter.timelineTrack === 'prime-earth-199999'
                    ? 'text-[#38BDF8]'
                    : 'text-[#E2B76E]'
                }
              >
                {chapter.timelineTrackLabel}
              </span>
            </div>
            <h3 className="font-display text-lg text-white leading-snug">
              {chapter.title}
            </h3>
            <p className="text-sm text-[#B8C4D8] leading-relaxed">
              {chapter.summary}
            </p>
            <p className="text-xs text-[#94A3B8] pt-2 border-t border-white/8 leading-relaxed">
              {chapter.continuityClarification}
            </p>
          </li>
        ))}
      </ol>
    </section>
  );
}
