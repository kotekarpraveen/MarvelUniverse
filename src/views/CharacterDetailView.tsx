import { ArrowLeft, ArrowRight, GitFork, Heart } from 'lucide-react';
import {
  getCharacterConnections,
  MOVIE_BY_ID,
  SERIES,
  UNIVERSE_BY_ID,
} from '../data';
import {
  getCharacterPortraitAttribution,
  resolveCharacterPortraitSrc,
} from '../data/visualAssetRegistry';
import { ResilientPortrait } from '../components/ui/ResilientPortrait';
import { MoviePosterFrame } from '../components/ui/MoviePosterFrame';
import { portalVars } from '../utils/portalStyle';
import type { Character } from '../types/multiverse';

interface CharacterDetailViewProps {
  character: Character;
  isFavorite: boolean;
  onToggleFavorite: (characterId: string) => void;
  onBack: () => void;
  onOpenUniverse: (universeId: string) => void;
  onOpenCharacter: (characterId: string) => void;
  onOpenMovie: (movieId: string) => void;
  onOpenCharacterTimeline: (characterId: string) => void;
}

export function CharacterDetailView({
  character,
  isFavorite,
  onToggleFavorite,
  onBack,
  onOpenUniverse,
  onOpenCharacter,
  onOpenMovie,
  onOpenCharacterTimeline,
}: CharacterDetailViewProps) {
  const universe = UNIVERSE_BY_ID[character.universeId];
  const connectedMovies = character.connectedMovieIds
    .map((id) => MOVIE_BY_ID[id])
    .filter(Boolean);
  const relationships = getCharacterConnections(character.id);
  const connectedSeries = SERIES
    .filter((series) => series.mainCharacterIds.includes(character.id))
    .sort((a, b) => a.releaseYear - b.releaseYear || a.chronologyOrder - b.chronologyOrder);

  return (
    <main className="relative z-10 min-h-screen pt-24 pb-20 px-4 sm:px-8">
      <div className="mx-auto max-w-[1260px] space-y-12">
        {/* Top Action Row */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#080E1C]/90 border border-white/12 text-xs font-medium text-[#D5DDEB] hover:text-white cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Character Gallery</span>
          </button>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => onOpenCharacterTimeline(character.id)}
              className="h-9 px-3.5 rounded-lg bg-[#080E1C]/90 border border-white/12 text-xs font-medium text-[#D5DDEB] hover:text-white hover:border-[#38BDF8]/50 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <GitFork className="w-3.5 h-3.5 text-[#38BDF8]" aria-hidden="true" />
              <span>Full Timeline Mode</span>
            </button>

            <button
              type="button"
              onClick={() => onToggleFavorite(character.id)}
              className={`h-9 px-4 rounded-lg text-xs font-medium border inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                isFavorite
                  ? 'bg-[#C81E3A]/22 border-[#C81E3A]/70 text-white'
                  : 'bg-[#080E1C]/90 border-white/12 text-[#D5DDEB] hover:text-white'
              }`}
            >
              <Heart
                className={`w-3.5 h-3.5 ${isFavorite ? 'fill-[#C81E3A] text-[#C81E3A]' : ''}`}
                aria-hidden="true"
              />
              <span>{isFavorite ? 'Saved Favourite' : 'Save Favourite'}</span>
            </button>
          </div>
        </div>

        {/* Hero 2-Column Cinematic Character World Stage */}
        <section className="relative rounded-2xl overflow-hidden border border-white/12 p-5 sm:p-8">
          {/* Atmospheric 16:9 Character Environment Backdrop */}
          <div className="absolute inset-0 pointer-events-none">
            <ResilientPortrait
              src={character.heroBackdropUrl}
              alt={`${character.name} cinematic world environment`}
              accentHex={character.accentHex}
              fallbackTitle={character.name}
              className="w-full h-full object-cover opacity-55"
            />
            <div
              className="absolute inset-0"
              style={{
                background:
                  'linear-gradient(105deg, rgba(4,6,11,0.94) 0%, rgba(7,12,24,0.88) 55%, rgba(7,12,24,0.78) 100%)',
              }}
            />
          </div>

          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            <div className="lg:col-span-5 rounded-2xl overflow-hidden border border-white/14 bg-[#070C18]/92 flex flex-col">
              <div className="relative flex-1 min-h-[380px] sm:min-h-[460px]">
                <ResilientPortrait
                  src={resolveCharacterPortraitSrc(character, 'w500')}
                  alt={character.imageAlt || character.name}
                  accentHex={character.accentHex}
                  fallbackTitle={character.name}
                  imgClassName="w-full h-full object-cover object-top"
                  priority
                  className="w-full h-full"
                />
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#050811] via-[#050811]/75 to-transparent" />
                <div className="absolute bottom-4 inset-x-5">
                  <p className="text-[11px] text-[#CBD5E1]">
                    {getCharacterPortraitAttribution(character)}
                  </p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 rounded-2xl bg-[#070C18]/88 border border-white/12 p-6 sm:p-9 flex flex-col justify-between gap-6">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#A8B3C7]">
                <button
                  type="button"
                  onClick={() => onOpenUniverse(character.universeId)}
                  className="font-mono-tabular hover:underline cursor-pointer"
                  style={{ color: character.accentHex }}
                >
                  {universe?.designation ?? character.continuityCategory}
                </button>
                <span aria-hidden="true">·</span>
                <span>{character.role}</span>
              </div>

              <h1 className="font-display text-3xl sm:text-5xl font-semibold text-white tracking-wide">
                {character.name}
              </h1>
              <p className="text-sm font-medium text-[#A8B3C7]">
                {character.alias}
                {character.portrayedBy ? (
                  <span className="text-[#CBD5E1]"> · Portrayed by {character.portrayedBy}</span>
                ) : null}
              </p>
              <p className="text-sm sm:text-base text-[#D5DDEB] leading-relaxed">
                {character.summary}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-white/8 text-xs">
                <div>
                  <span className="text-[#8B98B0] block">Primary Continuity</span>
                  <button
                    type="button"
                    onClick={() => onOpenUniverse(character.universeId)}
                    className="text-white font-medium hover:text-[#38BDF8] mt-1 cursor-pointer text-left"
                  >
                    {universe?.name ?? character.continuityCategory}
                  </button>
                </div>
                <div>
                  <span className="text-[#8B98B0] block">Verified First Appearance</span>
                  <button
                    type="button"
                    onClick={() => onOpenMovie(character.firstAppearanceMovieId)}
                    className="text-white font-medium hover:text-[#38BDF8] mt-1 cursor-pointer text-left"
                  >
                    {character.firstAppearanceLabel}
                  </button>
                </div>
              </div>
            </div>

            {/* Major Story Arcs */}
            <div className="pt-4 border-t border-white/8 space-y-2.5">
              <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-[#8B98B0]">
                Defining Story Arcs
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {character.storyArcs.map((arc, index) => (
                  <div
                    key={arc}
                    className="py-2 px-3 rounded-lg bg-white/[0.03] border border-white/8 text-xs text-[#D5DDEB]"
                  >
                    <span className="font-mono-tabular text-[#8B98B0] mr-2">
                      0{index + 1}.
                    </span>
                    {arc}
                  </div>
                ))}
              </div>
            </div>
          </div>
          </div>
        </section>

        {/* Character Visual Journey Timeline */}
        <section className="space-y-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-white/10 pb-3">
            <div>
              <h2 className="font-display text-2xl text-white tracking-wide">
                Character Story Journey
              </h2>
              <p className="text-xs text-[#A8B3C7] mt-1">
                Follow pivotal chapters across {character.name}&apos;s screen history. Select any chapter to open its film realm.
              </p>
            </div>
            <span className="text-xs font-mono-tabular text-[#8B98B0]">
              {character.milestones.length} pivotal chapters
            </span>
          </div>

          <div className="relative pl-6 sm:pl-10 space-y-6">
            <div
              className="absolute left-2 sm:left-3.5 top-2 bottom-2 w-px"
              style={{
                background: `linear-gradient(to bottom, ${character.accentHex}, rgba(255,255,255,0.08))`,
              }}
              aria-hidden="true"
            />

            {character.milestones.map((m, idx) => {
              const movie = MOVIE_BY_ID[m.movieId];
              return (
                <article
                  key={`${m.movieId}-${idx}`}
                  style={portalVars(
                    movie?.visualExperience.primaryHex ?? character.accentHex,
                    movie?.visualExperience.accentHex ?? character.secondaryHex,
                  )}
                  className="portal-realm-card-open group relative rounded-xl bg-[#070C18]/92 border border-white/10 p-5 sm:p-6"
                >
                  <span
                    className="absolute -left-[22px] sm:-left-[34px] top-6 w-3 h-3 rounded-full border-2 border-[#04060B]"
                    style={{ backgroundColor: character.accentHex }}
                    aria-hidden="true"
                  />

                  <div className="flex flex-col md:flex-row md:items-start justify-between gap-5">
                    <div className="flex items-start gap-4 min-w-0">
                      {movie && (
                        <button
                          type="button"
                          onClick={() => onOpenMovie(movie.id)}
                          className="w-16 sm:w-20 shrink-0 cursor-pointer"
                          aria-label={`Open ${movie.title}`}
                        >
                          <MoviePosterFrame
                            movie={movie}
                            size="xs"
                            showLicenseFooter={false}
                          />
                        </button>
                      )}
                      <div className="space-y-2 max-w-2xl min-w-0">
                        <div className="flex items-center gap-2 text-xs text-[#A8B3C7] font-mono-tabular">
                          <span className="text-[10px] uppercase tracking-[0.14em] text-[#8B98B0]">Story timeline</span>
                          <span style={{ color: character.accentHex }}>{m.year}</span>
                          <span aria-hidden="true">·</span>
                          <span>{movie?.title ?? m.movieId}</span>
                        </div>
                        <h3 className="font-display text-lg sm:text-xl font-semibold text-white">
                          {m.title}
                        </h3>
                        <p className="text-sm text-[#C1CCDF] leading-relaxed">
                          {m.eventSummary}
                        </p>
                        <p className="text-xs text-[#9AA8C0] pt-1">
                          <strong className="text-white font-medium">Turning Point:</strong>{' '}
                          {m.turningPoint}
                        </p>
                      </div>
                    </div>

                    {movie && (
                      <button
                        type="button"
                        onClick={() => onOpenMovie(movie.id)}
                        className="h-9 px-4 rounded-lg bg-white/6 hover:bg-[#38BDF8] hover:text-[#04060B] text-white text-xs font-medium inline-flex items-center gap-1.5 self-start whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                      >
                        <span>Travel to Film</span>
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* Alternate Versions & Character Relationships */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Alternate Reality Variants */}
          <div className="space-y-4">
            <h2 className="font-display text-xl text-white tracking-wide border-b border-white/10 pb-3">
              Alternate Reality Versions
            </h2>
            <div className="space-y-3">
              {character.alternateVersions.map((variant) => (
                <div
                  key={variant.name}
                  style={portalVars(character.accentHex, character.secondaryHex)}
                  className="portal-realm-card p-4 rounded-xl bg-[#070C18]/90 border border-white/10 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-sm font-semibold text-white">
                      {variant.name}
                    </h3>
                    <button
                      type="button"
                      onClick={() => onOpenUniverse(variant.universeId)}
                      className="text-[11px] font-mono-tabular text-[#38BDF8] hover:underline cursor-pointer shrink-0"
                    >
                      {variant.universeLabel}
                    </button>
                  </div>
                  <p className="text-xs text-[#A8B3C7] leading-relaxed">
                    {variant.note}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Character Relationships */}
          <div className="space-y-4">
            <h2 className="font-display text-xl text-white tracking-wide border-b border-white/10 pb-3">
              Connected Characters
            </h2>
            {relationships.length === 0 ? (
              <p className="text-sm text-[#A8B3C7]">
                Primary standalone nexus anchor within {universe?.name}.
              </p>
            ) : (
              <div className="space-y-3">
                {relationships.map(({ target, relationship, description }) => (
                  <button
                    key={target.id}
                    type="button"
                    onClick={() => onOpenCharacter(target.id)}
                    style={portalVars(target.accentHex, target.secondaryHex)}
                    className="portal-realm-card group w-full text-left p-4 rounded-xl bg-[#070C18]/90 border border-white/10 flex items-center gap-4 cursor-pointer"
                  >
                    <ResilientPortrait
                      src={resolveCharacterPortraitSrc(target, 'w185')}
                      alt={target.imageAlt || target.name}
                      accentHex={target.accentHex}
                      fallbackTitle={target.name}
                      imgClassName="portal-portrait-img w-full h-full object-cover object-[50%_18%]"
                      className="w-14 h-14 rounded-full shrink-0 border border-white/15"
                    />
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-display text-sm font-semibold text-white">
                          {target.name}
                        </span>
                        <span className="text-xs text-[#E2B76E]">· {relationship}</span>
                      </div>
                      <p className="text-xs text-[#A8B3C7] line-clamp-2">{description}</p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Connected Television Series */}
        {connectedSeries.length > 0 && (
          <section className="space-y-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-white/10 pb-3">
              <div>
                <h2 className="font-display text-xl text-white tracking-wide">
                  TV Series Appearances ({connectedSeries.length})
                </h2>
                <p className="text-xs text-[#A8B3C7] mt-1">
                  Television stories featuring {character.name}, with season details and continuity context.
                </p>
              </div>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {connectedSeries.map((series) => {
                const seriesMovies = series.connectedMovieIds
                  .map((id) => MOVIE_BY_ID[id])
                  .filter(Boolean);
                return (
                  <article
                    key={series.id}
                    className="portal-realm-card p-5 rounded-xl bg-[#070C18]/90 border border-white/10 space-y-3"
                    style={portalVars(series.accentHex, character.secondaryHex)}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="space-y-1">
                        <p className="text-[11px] uppercase tracking-[0.16em] text-[#8B98B0]">
                          {series.releaseYear} · {series.phaseLabel}
                        </p>
                        <h3 className="font-display text-lg font-semibold text-white">
                          {series.title}
                        </h3>
                      </div>
                      <span className="text-xs rounded-full px-2.5 py-1 border border-white/12 bg-white/[0.04] text-[#D5DDEB]">
                        {series.seasons}
                      </span>
                    </div>
                    <p className="text-sm text-[#C1CCDF] leading-relaxed">
                      {series.storySummary}
                    </p>
                    <div className="text-xs text-[#9AA8C0] space-y-1">
                      <p><span className="text-[#D5DDEB]">Continuity:</span> {series.continuityCategory}</p>
                      <p><span className="text-[#D5DDEB]">Timeline:</span> {series.chronologyEra}</p>
                      <p className="leading-relaxed">{series.chronologyNote}</p>
                    </div>
                    {seriesMovies.length > 0 && (
                      <div className="pt-3 border-t border-white/10 space-y-2">
                        <p className="text-[11px] uppercase tracking-[0.14em] text-[#8B98B0]">Connected films</p>
                        <div className="flex flex-wrap gap-2">
                          {seriesMovies.map((movie) => (
                            <button
                              key={movie.id}
                              type="button"
                              onClick={() => onOpenMovie(movie.id)}
                              className="text-xs px-2.5 py-1.5 rounded-lg border border-white/10 bg-white/[0.04] text-[#D5DDEB] hover:text-white hover:border-[#38BDF8]/50 transition-colors"
                            >
                              {movie.title}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          </section>
        )}

        {/* Connected Filmography Strip with 2:3 Posters */}
        <section className="space-y-4">
          <h2 className="font-display text-xl text-white tracking-wide border-b border-white/10 pb-3">
            Connected Films ({connectedMovies.length})
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {connectedMovies.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => onOpenMovie(m.id)}
                style={portalVars(
                  m.visualExperience.primaryHex,
                  m.visualExperience.accentHex,
                )}
                className="portal-realm-card group p-3.5 rounded-xl bg-[#070C18]/90 border border-white/10 text-left cursor-pointer flex items-center gap-4"
              >
                <div className="w-16 shrink-0">
                  <MoviePosterFrame
                    movie={m}
                    size="xs"
                    showLicenseFooter={false}
                  />
                </div>
                <div className="min-w-0 space-y-1">
                  <div className="text-xs font-mono-tabular text-[#8B98B0]">
                    {m.releaseYear} · {m.continuityCategory}
                  </div>
                  <div className="font-display text-base font-semibold text-white truncate">
                    {m.title}
                  </div>
                  <div className="text-xs text-[#A8B3C7] truncate">
                    Dir. {m.director} · {m.phaseLabel}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
