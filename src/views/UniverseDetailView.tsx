import { ArrowLeft, ArrowRight, Bookmark, Check, Star } from 'lucide-react';
import {
  CHARACTER_BY_ID,
  MOVIE_BY_ID,
  SERIES,
  UNIVERSE_BY_ID,
} from '../data';
import {
  getCharacterPortraitCaption,
  resolveCharacterPortraitSrc,
} from '../data/visualAssetRegistry';
import { ResilientPortrait } from '../components/ui/ResilientPortrait';
import { MoviePosterFrame } from '../components/ui/MoviePosterFrame';
import { portalVars } from '../utils/portalStyle';
import type { Universe } from '../types/multiverse';

interface UniverseDetailViewProps {
  universe: Universe;
  isPreferred: boolean;
  watchlist: string[];
  watched: string[];
  onSetPreferred: (id: string) => void;
  onToggleWatchlist: (movieId: string) => void;
  onBackToMultiverse: () => void;
  onOpenUniverse: (universe: Universe) => void;
  onOpenCharacter: (characterId: string) => void;
  onOpenMovie: (movieId: string) => void;
}

export function UniverseDetailView({
  universe,
  isPreferred,
  watchlist,
  watched,
  onSetPreferred,
  onToggleWatchlist,
  onBackToMultiverse,
  onOpenUniverse,
  onOpenCharacter,
  onOpenMovie,
}: UniverseDetailViewProps) {
  const characters = universe.characterIds
    .map((id) => CHARACTER_BY_ID[id])
    .filter(Boolean);
  const movies = universe.movieIds.map((id) => MOVIE_BY_ID[id]).filter(Boolean);
  const series = SERIES.filter((item) => item.universeId === universe.id).sort((a, b) => a.releaseYear - b.releaseYear || a.title.localeCompare(b.title));
  const relatedUniverses = universe.relatedUniverseIds
    .map((id) => UNIVERSE_BY_ID[id])
    .filter(Boolean);

  return (
    <main className="relative z-10 min-h-screen pt-24 pb-20 px-4 sm:px-8">
      <div className="mx-auto max-w-[1280px] space-y-12">
        {/* Top Back Navigation & Hero Framing */}
        <section className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <button
              type="button"
              onClick={onBackToMultiverse}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#080E1C]/90 border border-white/12 text-xs font-medium text-[#D5DDEB] hover:text-white hover:border-white/30 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Return to Multiverse Nexus</span>
            </button>

            <button
              type="button"
              onClick={() => onSetPreferred(universe.id)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                isPreferred
                  ? 'bg-[#E2B76E]/20 border-[#E2B76E]/70 text-[#E2B76E]'
                  : 'bg-[#080E1C]/90 border-white/12 text-[#D5DDEB] hover:text-white'
              }`}
            >
              <Star
                className={`w-3.5 h-3.5 ${isPreferred ? 'fill-[#E2B76E]' : ''}`}
                aria-hidden="true"
              />
              <span>{isPreferred ? 'Preferred Universe Saved' : 'Set as Preferred Universe'}</span>
            </button>
          </div>

          {/* Spacious Editorial Hero leaving room for the live 3D environment behind */}
          <div className="max-w-3xl rounded-2xl bg-[#070C18]/86 border border-white/10 p-6 sm:p-9 space-y-4">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#A8B3C7]">
              <span
                className="font-mono-tabular font-medium"
                style={{ color: universe.visualTheme.primaryHex }}
              >
                {universe.designation}
              </span>
              <span aria-hidden="true">·</span>
              <span>{universe.continuityCategory}</span>
              <span aria-hidden="true">·</span>
              <span>{universe.eraSpan}</span>
            </div>

            <h1 className="font-display text-3xl sm:text-5xl font-semibold text-white tracking-wide text-balance-safe">
              {universe.name}
            </h1>

            <p className="text-sm sm:text-base text-[#D5DDEB] leading-relaxed">
              {universe.description}
            </p>

            <div className="pt-3 border-t border-white/8 text-xs text-[#9AA8C0] leading-relaxed">
              <strong className="text-white font-medium">Continuity Verification:</strong>{' '}
              {universe.canonNote}
            </div>
          </div>
        </section>

        {/* Characters in this Reality */}
        {characters.length > 0 && <section className="space-y-5">
          <div className="flex items-baseline justify-between border-b border-white/10 pb-3">
            <h2 className="font-display text-xl sm:text-2xl text-white tracking-wide">
              Key Figures in {universe.name}
            </h2>
            <span className="text-xs font-mono-tabular text-[#8B98B0]">
              {characters.length} indexed
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {characters.map((char) => (
              <button
                key={char.id}
                type="button"
                onClick={() => onOpenCharacter(char.id)}
                style={portalVars(char.accentHex, char.secondaryHex)}
                className="portal-realm-card group text-left rounded-xl bg-[#070C18]/90 border border-white/10 cursor-pointer flex items-stretch gap-4 p-3.5"
              >
                <ResilientPortrait
                  src={resolveCharacterPortraitSrc(char, 'w342')}
                  alt={char.imageAlt || char.name}
                  accentHex={char.accentHex}
                  fallbackTitle={char.name}
                  imgClassName="portal-portrait-img w-full h-full object-cover object-[50%_16%]"
                  className="w-24 h-32 rounded-lg shrink-0"
                />
                <div className="flex flex-col justify-between py-1 min-w-0">
                  <div>
                    <h3 className="font-display text-base font-semibold text-white group-hover:text-[#38BDF8] transition-colors">
                      {char.name}
                    </h3>
                    <p className="text-xs text-[#A8B3C7] mt-0.5 line-clamp-1">
                      {char.role}
                    </p>
                    {char.portrayedBy && (
                      <p className="text-[10px] uppercase tracking-[0.12em] text-[#8B98B0] mt-1 line-clamp-1">
                        {getCharacterPortraitCaption(char)}
                      </p>
                    )}
                    <p className="text-xs text-[#8B98B0] mt-2 line-clamp-2">
                      {char.summary}
                    </p>
                  </div>
                  <div className="text-[11px] font-mono-tabular text-[#A8B3C7] mt-2">
                    {char.connectedMovieIds.length} connected films
                  </div>
                </div>
              </button>
            ))}
          </div>
        </section>}

        {/* Connected Films in this Reality */}
        <section className="space-y-5">
          <div className="flex items-baseline justify-between border-b border-white/10 pb-3">
            <h2 className="font-display text-xl sm:text-2xl text-white tracking-wide">
              Connected Films
            </h2>
            <span className="text-xs font-mono-tabular text-[#8B98B0]">
              {movies.length} entries
            </span>
          </div>

          <div className="divide-y divide-white/8 rounded-xl bg-[#070C18]/90 border border-white/10 overflow-hidden">
            {movies.map((movie) => {
              const inList = watchlist.includes(movie.id);
              const isSeen = watched.includes(movie.id);
              return (
                <div
                  key={movie.id}
                  style={portalVars(
                    movie.visualExperience.primaryHex,
                    movie.visualExperience.accentHex,
                  )}
                  className="portal-realm-row p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="flex items-start gap-4 min-w-0">
                    <button
                      type="button"
                      onClick={() => onOpenMovie(movie.id)}
                      className="w-14 sm:w-16 shrink-0 cursor-pointer"
                      aria-label={`Open ${movie.title}`}
                    >
                      <MoviePosterFrame
                        movie={movie}
                        size="xs"
                        showLicenseFooter={false}
                      />
                    </button>
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2 text-xs text-[#8B98B0] font-mono-tabular">
                        <span>{movie.releaseYear}</span>
                        <span aria-hidden="true">·</span>
                        <span>{movie.phaseLabel}</span>
                        {movie.runtimeMinutes && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{movie.runtimeMinutes} min</span>
                          </>
                        )}
                        {isSeen && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-[#E2B76E]">Watched</span>
                          </>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => onOpenMovie(movie.id)}
                        className="font-display text-lg text-white hover:text-[#38BDF8] transition-colors text-left cursor-pointer"
                      >
                        {movie.title}
                      </button>
                      <p className="text-xs sm:text-sm text-[#A8B3C7] max-w-2xl line-clamp-2">
                        {movie.storySummary}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onToggleWatchlist(movie.id)}
                      className={`h-9 px-3 rounded-md text-xs font-medium inline-flex items-center gap-1.5 border transition-colors cursor-pointer ${
                        inList
                          ? 'bg-[#38BDF8]/18 border-[#38BDF8]/60 text-white'
                          : 'bg-white/5 border-white/10 text-[#C1CCDF] hover:text-white'
                      }`}
                    >
                      {inList ? (
                        <Check className="w-3.5 h-3.5 text-[#38BDF8]" />
                      ) : (
                        <Bookmark className="w-3.5 h-3.5" />
                      )}
                      <span>{inList ? 'In Watchlist' : 'Watchlist'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenMovie(movie.id)}
                      className="h-9 px-3.5 rounded-md text-xs font-medium bg-white/8 hover:bg-[#38BDF8] hover:text-[#04060B] text-white transition-colors inline-flex items-center gap-1 cursor-pointer"
                    >
                      <span>Open</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Series in this Reality */}
        {series.length > 0 && (
          <section className="space-y-5">
            <div className="flex items-baseline justify-between border-b border-white/10 pb-3">
              <h2 className="font-display text-xl sm:text-2xl text-white tracking-wide">Series in this Continuity</h2>
              <span className="text-xs font-mono-tabular text-[#8B98B0]">{series.length} entries</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {series.map((item) => (
                <article key={item.id} className="rounded-xl bg-[#070C18]/90 border border-white/10 p-5 space-y-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#8B98B0] font-mono-tabular">
                    <span>{item.releaseYear}</span><span aria-hidden="true">·</span><span>{item.seasons}</span>
                  </div>
                  <h3 className="font-display text-lg text-white">{item.title}</h3>
                  <p className="text-sm text-[#A8B3C7] leading-relaxed">{item.storySummary}</p>
                  <p className="text-[11px] text-[#8B98B0]">{item.phaseLabel} · {item.continuityCategory}</p>
                </article>
              ))}
            </div>
          </section>
        )}

        {/* Cross-Reality Bridges */}
        {relatedUniverses.length > 0 && (
          <section className="space-y-4">
            <h2 className="font-display text-xl text-white tracking-wide">
              Navigate to Connected Realities
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {relatedUniverses.map((rel) => (
                <button
                  key={rel.id}
                  type="button"
                  onClick={() => onOpenUniverse(rel)}
                  style={portalVars(
                    rel.visualTheme.primaryHex,
                    rel.visualTheme.secondaryHex,
                  )}
                  className="portal-realm-card p-5 rounded-xl bg-[#070C18]/90 border border-white/10 text-left cursor-pointer space-y-2"
                >
                  <div
                    className="text-xs font-mono-tabular"
                    style={{ color: rel.visualTheme.primaryHex }}
                  >
                    {rel.designation}
                  </div>
                  <div className="font-display text-base font-semibold text-white">
                    {rel.name}
                  </div>
                  <p className="text-xs text-[#A8B3C7] line-clamp-2">
                    {rel.shortTagline}
                  </p>
                </button>
              ))}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
