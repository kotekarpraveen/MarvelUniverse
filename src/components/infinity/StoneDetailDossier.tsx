import { ArrowLeft, ArrowUpRight, Film, MapPin, Shield, Sparkles } from 'lucide-react';
import { getCharacterById, getMovieById } from '../../data';
import { INFINITY_STONES, type InfinityStoneData } from '../../data/infinityStones';
import { MoviePosterFrame } from '../ui/MoviePosterFrame';
import type { InfinityStoneId, Movie } from '../../types/multiverse';

interface StoneDetailDossierProps {
  stone: InfinityStoneData;
  onSelectStone: (stoneId: InfinityStoneId) => void;
  onReturnToCollection: () => void;
  onOpenMovie: (movieId: string) => void;
  onOpenCharacter: (characterId: string) => void;
}

export function StoneDetailDossier({
  stone,
  onSelectStone,
  onReturnToCollection,
  onOpenMovie,
  onOpenCharacter,
}: StoneDetailDossierProps) {
  const connectedMovies = stone.movieConnections
    .map((conn) => {
      const movie = getMovieById(conn.movieId);
      return movie ? { conn, movie } : null;
    })
    .filter((entry): entry is { conn: InfinityStoneData['movieConnections'][number]; movie: Movie } =>
      Boolean(entry),
    );

  const connectedCharacters = stone.connectedCharacterIds
    .map((id) => getCharacterById(id))
    .filter((c): c is NonNullable<typeof c> => Boolean(c));

  return (
    <section
      aria-labelledby="stone-dossier-heading"
      className="mx-auto max-w-[1320px] px-4 sm:px-8 py-12 sm:py-16 border-t border-white/10"
    >
      {/* Top Stone Switcher & Return Control */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-8 border-b border-white/10">
        <button
          type="button"
          onClick={onReturnToCollection}
          className="h-10 px-4 inline-flex items-center gap-2 rounded-lg bg-[#0A1020] border border-white/12 text-xs sm:text-sm font-medium text-[#D5DDEB] hover:text-white hover:border-white/30 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Return to Six-Stone Collection</span>
        </button>

        <div
          role="tablist"
          aria-label="Switch Infinity Stone"
          className="flex items-center gap-1.5 overflow-x-auto max-w-full p-1 rounded-lg bg-[#0A1020] border border-white/10"
        >
          {INFINITY_STONES.map((item) => {
            const active = item.id === stone.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onSelectStone(item.id)}
                className={`h-9 px-3 rounded-md text-xs font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-white/12 text-white'
                    : 'text-[#A8B3C7] hover:text-white hover:bg-white/5'
                }`}
              >
                <span
                  aria-hidden="true"
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: item.hex }}
                />
                <span>{item.aspect}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Primary Dossier Header & Specs */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 mt-8 items-start">
        <div className="lg:col-span-7 space-y-6">
          <div className="space-y-2.5">
            <p className="text-xs font-medium text-[#A8B3C7] tracking-wide">
              Aspect of {stone.aspect} · {stone.colorName} Singularity · Gauntlet Slot {stone.gauntletSlotOrder}/6 ({stone.gauntletSlotName})
            </p>
            <h2
              id="stone-dossier-heading"
              className="font-display text-3xl sm:text-5xl font-semibold text-white tracking-wide text-balance-safe"
            >
              {stone.name}
            </h2>
            <p className="text-base text-[#D5DDEB] leading-relaxed max-w-2xl">
              {stone.powerSummary}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-4 border-t border-white/10">
            <div className="space-y-1.5">
              <p className="text-xs font-medium text-[#A8B3C7] flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5 text-[#E2B76E]" aria-hidden="true" />
                <span>Original Container</span>
              </p>
              <p className="text-sm sm:text-base font-semibold text-white">
                {stone.container}
              </p>
              {stone.secondaryVessel && (
                <p className="text-xs text-[#A8B3C7]">
                  Later Vessel: {stone.secondaryVessel}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <p className="text-xs font-medium text-[#A8B3C7] flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#38BDF8]" aria-hidden="true" />
                <span>MCU Movement Path</span>
              </p>
              <p className="text-sm font-medium text-white leading-snug">
                {stone.primaryLocation}
              </p>
            </div>
          </div>

          {stone.acquisitionCondition && (
            <div className="p-5 rounded-xl bg-[#120D0A] border border-[#F97316]/30 space-y-1.5">
              <p className="text-xs font-semibold text-[#FDBA74] tracking-wide">
                Acquisition Condition
              </p>
              <p className="text-sm text-[#F4F6FA] leading-relaxed">
                {stone.acquisitionCondition}
              </p>
            </div>
          )}

          <div className="space-y-3 pt-2">
            <h3 className="font-display text-lg text-white tracking-wide">
              Discovery & MCU Continuity History
            </h3>
            <p className="text-sm text-[#B8C4D8] leading-relaxed">
              {stone.discovery}
            </p>
            <p className="text-sm text-[#B8C4D8] leading-relaxed">
              {stone.history}
            </p>
            <p className="text-xs text-[#94A3B8] pt-1">
              MCU Film Continuity Note: {stone.mcuCanonNote}
            </p>
          </div>
        </div>

        {/* Right Column: Powers & Key Characters */}
        <div className="lg:col-span-5 space-y-6">
          <div className="p-6 rounded-xl bg-[#090F1E] border border-white/10 space-y-4">
            <h3 className="font-display text-base text-white tracking-wide flex items-center gap-2">
              <Sparkles className="w-4 h-4" style={{ color: stone.hex }} aria-hidden="true" />
              <span>Observed MCU Powers</span>
            </h3>
            <ul className="space-y-3 text-sm text-[#D5DDEB]">
              {stone.powers.map((power) => (
                <li key={power} className="flex items-start gap-3">
                  <span
                    aria-hidden="true"
                    className="w-1.5 h-1.5 rounded-full mt-2 shrink-0"
                    style={{ backgroundColor: stone.hex }}
                  />
                  <span className="leading-relaxed">{power}</span>
                </li>
              ))}
            </ul>
          </div>

          {connectedCharacters.length > 0 && (
            <div className="p-6 rounded-xl bg-[#090F1E] border border-white/10 space-y-4">
              <h3 className="font-display text-base text-white tracking-wide">
                Key Holders & Guardians
              </h3>
              <div className="flex flex-wrap gap-2">
                {connectedCharacters.map((char) => (
                  <button
                    key={char.id}
                    type="button"
                    onClick={() => onOpenCharacter(char.id)}
                    className="h-9 px-3.5 rounded-lg bg-[#0E162B] border border-white/10 hover:border-[#38BDF8]/50 text-xs font-medium text-[#E2E8F0] hover:text-white inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <span>{char.name}</span>
                    <ArrowUpRight className="w-3.5 h-3.5 text-[#A8B3C7]" aria-hidden="true" />
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Stone Movement Timeline */}
      <div className="mt-12 pt-10 border-t border-white/10 space-y-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="font-display text-xl sm:text-2xl text-white tracking-wide">
            {stone.name} Transfer Timeline
          </h3>
          <p className="text-xs text-[#A8B3C7] font-mono-tabular">
            {stone.timeline.length} Verified MCU Transfers
          </p>
        </div>

        <ol className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {stone.timeline.map((step, idx) => {
            const linkedMovie = step.movieId ? getMovieById(step.movieId) : undefined;
            return (
              <li
                key={step.id}
                className="p-5 rounded-xl bg-[#090F1E] border border-white/10 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2 text-xs text-[#A8B3C7] font-mono-tabular">
                    <span>
                      0{idx + 1}. {step.era}
                    </span>
                    <span className="text-[#94A3B8]">
                      {step.depiction === 'off-screen'
                        ? 'Off-Screen'
                        : step.depiction === 'mid-credits'
                          ? 'Mid-Credits'
                          : 'On-Screen'}
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-white">
                    {step.holder}
                  </p>
                  <p className="text-xs text-[#A8B3C7]">
                    {step.location} · {step.containerState}
                  </p>
                  <p className="text-xs sm:text-sm text-[#B8C4D8] leading-relaxed">
                    {step.summary}
                  </p>
                </div>

                {linkedMovie && (
                  <button
                    type="button"
                    onClick={() => onOpenMovie(linkedMovie.id)}
                    className="pt-3 border-t border-white/8 text-left text-xs font-medium text-[#38BDF8] hover:text-[#7DD3FC] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Film className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span className="truncate">
                      {linkedMovie.title} ({linkedMovie.releaseYear})
                    </span>
                  </button>
                )}
              </li>
            );
          })}
        </ol>
      </div>

      {/* Connected MARVELVERSE Films (Reusing Official MoviePosterFrame with Audio Previews) */}
      <div className="mt-12 pt-10 border-t border-white/10 space-y-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h3 className="font-display text-xl sm:text-2xl text-white tracking-wide">
              Connected MCU Films
            </h3>
            <p className="text-xs sm:text-sm text-[#A8B3C7] mt-1">
              Select any film to open its full MARVELVERSE detail page, or hover to preview its original score motif.
            </p>
          </div>
          <span className="text-xs font-mono-tabular text-[#A8B3C7]">
            {connectedMovies.length} Connected Titles
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {connectedMovies.map(({ conn, movie }) => (
            <article
              key={movie.id}
              className="group rounded-xl bg-[#090F1E] border border-white/10 hover:border-white/25 transition-colors p-4 flex gap-4 items-start"
            >
              <button
                type="button"
                onClick={() => onOpenMovie(movie.id)}
                className="w-24 sm:w-28 shrink-0 cursor-pointer text-left"
                aria-label={`Open ${movie.title} detail page`}
              >
                <MoviePosterFrame movie={movie} size="sm" enableAudioPreview />
              </button>

              <div className="min-w-0 flex-1 space-y-2">
                <p className="text-xs text-[#A8B3C7] font-mono-tabular">
                  {movie.releaseYear} · {conn.depiction === 'off-screen' ? 'Off-Screen Reference' : conn.depiction === 'mid-credits' ? 'Mid-Credits Scene' : 'On-Screen'}
                </p>
                <button
                  type="button"
                  onClick={() => onOpenMovie(movie.id)}
                  className="text-left font-display text-base text-white group-hover:text-[#38BDF8] transition-colors cursor-pointer block leading-snug"
                >
                  {movie.title}
                </button>
                <p className="text-xs font-medium text-[#E2B76E]">
                  {conn.roleLabel}
                </p>
                <p className="text-xs text-[#B8C4D8] leading-relaxed">
                  {conn.connectionReason}
                </p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
