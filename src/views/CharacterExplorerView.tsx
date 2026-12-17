import { useMemo, useState } from 'react';
import { ArrowRight, ChevronDown, Heart, Search } from 'lucide-react';
import { CHARACTERS, MOVIE_BY_ID, UNIVERSE_BY_ID } from '../data';
import {
  getCharacterPortraitAttribution,
  getCharacterPortraitCaption,
  resolveCharacterPortraitSrc,
} from '../data/visualAssetRegistry';
import { ResilientPortrait } from '../components/ui/ResilientPortrait';
import { portalVars } from '../utils/portalStyle';
import type { Character, ContinuityCategory } from '../types/multiverse';

interface CharacterExplorerViewProps {
  focusedCharacter: Character;
  favoriteCharacters: string[];
  onFocusCharacter: (character: Character) => void;
  onOpenCharacter: (characterId: string) => void;
  onToggleFavorite: (characterId: string) => void;
}

const FILTERS: ('All' | ContinuityCategory)[] = [
  'All',
  'Marvel Cinematic Universe',
  'X-Men Film Continuity',
  'Spider-Man Film Continuities',
  'Sony Spider-Man Universe',
  'Alternate Realities & Crossovers',
  'Other Marvel Film Continuities',
];

export function CharacterExplorerView({
  focusedCharacter,
  favoriteCharacters,
  onFocusCharacter,
  onOpenCharacter,
  onToggleFavorite,
}: CharacterExplorerViewProps) {
  const [filter, setFilter] = useState<'All' | ContinuityCategory>('All');
  const [query, setQuery] = useState('');

  const filteredCharacters = useMemo(() => {
    const q = query.trim().toLowerCase();
    return CHARACTERS.filter((c) => {
      if (filter !== 'All' && c.continuityCategory !== filter) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.alias.toLowerCase().includes(q) ||
        (c.portrayedBy ?? '').toLowerCase().includes(q) ||
        c.role.toLowerCase().includes(q) ||
        c.continuityCategory.toLowerCase().includes(q)
      );
    });
  }, [filter, query]);

  const activeUniverse = UNIVERSE_BY_ID[focusedCharacter.universeId];
  const isFav = favoriteCharacters.includes(focusedCharacter.id);

  return (
    <main className="relative z-10 pb-20">
      {/* ================================================================
          STAGE 1: UNOBSTRUCTED 3D CHARACTER PORTAL VIEWPORT
          ================================================================ */}
      <section className="min-h-screen flex flex-col justify-between pt-20 pb-6 px-4 sm:px-8 pointer-events-none">
        {/* Top Framing & Continuity Filter Bar */}
        <div className="mx-auto w-full max-w-[1360px] flex flex-col lg:flex-row lg:items-end justify-between gap-4 pointer-events-auto">
          <div>
            <p className="text-xs tracking-[0.22em] uppercase text-[#E2B76E]">
              Portrait-Led Dimensional Gallery · {CHARACTERS.length} Multiverse Figures
            </p>
            <h1 className="font-display text-2xl sm:text-4xl font-semibold text-white tracking-wider mt-1">
              Multiverse Characters
            </h1>
          </div>

          <div
            className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0"
            role="tablist"
            aria-label="Filter characters by continuity"
          >
            {FILTERS.map((cat) => {
              const count =
                cat === 'All'
                  ? CHARACTERS.length
                  : CHARACTERS.filter((c) => c.continuityCategory === cat).length;
              return (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={filter === cat}
                  onClick={() => setFilter(cat)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    filter === cat
                      ? 'bg-[#38BDF8] text-[#04060B] font-semibold'
                      : 'bg-[#080E1C]/88 border border-white/10 text-[#A8B3C7] hover:text-white'
                  }`}
                >
                  {cat === 'All' ? `All (${count})` : `${cat} (${count})`}
                </button>
              );
            })}
          </div>
        </div>

        {/* Bottom Spatial Character Spotlight & Quick Portal Dock */}
        <div className="mx-auto w-full max-w-[1220px] space-y-3 pointer-events-auto">
          <div className="rounded-xl bg-[#070C18]/92 border border-white/12 p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1 min-w-0">
              <div className="flex flex-wrap items-center gap-x-2 text-xs text-[#A8B3C7]">
                <span
                  className="font-mono-tabular"
                  style={{ color: focusedCharacter.accentHex }}
                >
                  {activeUniverse?.designation ?? focusedCharacter.continuityCategory}
                </span>
                <span aria-hidden="true">·</span>
                <span>First Appearance: {focusedCharacter.firstAppearanceLabel}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-tabular">
                  {focusedCharacter.connectedMovieIds.length} films
                </span>
              </div>
              <h2 className="font-display text-xl sm:text-2xl font-semibold text-white">
                {focusedCharacter.name}{' '}
                <span className="text-sm font-sans font-normal text-[#9AA8C0]">
                  — {focusedCharacter.alias}
                </span>
              </h2>
              <p className="text-xs sm:text-sm text-[#C1CCDF] max-w-2xl line-clamp-2">
                {focusedCharacter.summary}
              </p>
              <p className="text-[11px] text-[#9AA8C0]">
                {getCharacterPortraitAttribution(focusedCharacter)}
              </p>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => onToggleFavorite(focusedCharacter.id)}
                className={`h-10 px-3.5 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                  isFav
                    ? 'bg-[#C81E3A]/22 border-[#C81E3A]/70 text-white'
                    : 'bg-white/5 border-white/12 text-[#D5DDEB] hover:text-white'
                }`}
                aria-label={isFav ? 'Remove from favourite characters' : 'Save favourite character'}
              >
                <Heart
                  className={`w-3.5 h-3.5 ${isFav ? 'fill-[#C81E3A] text-[#C81E3A]' : ''}`}
                  aria-hidden="true"
                />
                <span>{isFav ? 'Saved' : 'Favourite'}</span>
              </button>

              <button
                type="button"
                onClick={() => onOpenCharacter(focusedCharacter.id)}
                className="h-10 px-5 rounded-lg bg-[#38BDF8] hover:bg-[#7DD3FC] text-[#04060B] font-semibold text-xs sm:text-sm inline-flex items-center gap-2 whitespace-nowrap cursor-pointer transition-colors"
              >
                <span>Open Dossier</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Horizontal Scrollable Portal Switcher Strip */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {filteredCharacters.map((char, index) => {
              const active = char.id === focusedCharacter.id;
              return (
                <button
                  key={char.id}
                  type="button"
                  onClick={() => onFocusCharacter(char)}
                  onDoubleClick={() => onOpenCharacter(char.id)}
                  className={`group w-36 shrink-0 rounded-xl overflow-hidden text-left border transition-all cursor-pointer bg-[#070C18]/92 ${
                    active
                      ? 'border-[#38BDF8] ring-1 ring-[#38BDF8]/40'
                      : 'border-white/10 hover:border-white/30'
                  }`}
                >
                  <div className="relative h-20 w-full">
                    <ResilientPortrait
                      src={resolveCharacterPortraitSrc(char, 'w185')}
                      alt={char.imageAlt || char.name}
                      priority={index < 8}
                      accentHex={char.accentHex}
                      fallbackTitle={char.name}
                      imgClassName="w-full h-full object-cover object-[50%_18%]"
                      className="w-full h-full"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#050811] via-[#050811]/35 to-transparent" />
                    <div className="absolute bottom-1.5 inset-x-2">
                      <div className="font-display text-xs font-semibold text-white truncate">
                        {char.name}
                      </div>
                      <div className="text-[10px] text-[#A8B3C7] font-mono-tabular truncate">
                        {char.connectedMovieIds.length} films
                      </div>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="flex justify-center pt-1">
            <a
              href="#complete-character-roster"
              className="inline-flex items-center gap-1.5 text-xs text-[#A8B3C7] hover:text-white transition-colors"
            >
              <span>Browse Complete {filteredCharacters.length}-Character Roster Below</span>
              <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          </div>
        </div>
      </section>

      {/* ================================================================
          STAGE 2: COMPLETE MULTIVERSE CHARACTER DIRECTORY (ALL 20 FIGURES)
          ================================================================ */}
      <section
        id="complete-character-roster"
        className="mx-auto max-w-[1360px] px-4 sm:px-8 pt-10 space-y-6"
      >
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-white/10 pb-4">
          <div>
            <p className="text-xs tracking-[0.2em] uppercase text-[#38BDF8]">
              Complete Multiverse Index
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-white mt-1">
              All {filteredCharacters.length} Heroes, Anti-Heroes & Cosmic Figures
            </h2>
          </div>

          <div className="relative w-full sm:w-72">
            <Search
              className="w-4 h-4 text-[#8B98B0] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search character, alias, or role..."
              aria-label="Search characters"
              className="w-full h-9 pl-9 pr-3 rounded-lg bg-[#080E1C]/92 border border-white/12 text-xs text-white placeholder:text-[#8B98B0] focus:outline-none focus:border-[#38BDF8]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {filteredCharacters.map((char, index) => {
            const active = char.id === focusedCharacter.id;
            const fav = favoriteCharacters.includes(char.id);
            const firstMovie = MOVIE_BY_ID[char.firstAppearanceMovieId];
            return (
              <article
                key={char.id}
                style={portalVars(char.accentHex, char.secondaryHex)}
                className={`portal-realm-card group rounded-xl bg-[#070C18]/94 border flex flex-col justify-between ${
                  active
                    ? 'border-[#38BDF8]'
                    : 'border-white/10'
                }`}
              >
                <div>
                  <div
                    className="relative aspect-[6/7] w-full cursor-pointer overflow-hidden"
                    onClick={() => {
                      onFocusCharacter(char);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                  >
                    <ResilientPortrait
                      src={resolveCharacterPortraitSrc(char, 'w342')}
                      alt={char.imageAlt || char.name}
                      priority={index < 8}
                      accentHex={char.accentHex}
                      fallbackTitle={char.name}
                      caption={getCharacterPortraitCaption(char)}
                      imgClassName="portal-portrait-img w-full h-full object-cover object-[50%_16%]"
                      className="w-full h-full"
                    />
                    <div className="pointer-events-none absolute inset-x-0 top-0 h-14 bg-gradient-to-b from-[#070C18]/80 via-[#070C18]/30 to-transparent" />
                    <div className="absolute top-2.5 left-3.5 right-3.5 flex items-center justify-between text-[11px] font-mono-tabular">
                      <span
                        className="px-1.5 py-0.5 rounded bg-[#070C18]/75"
                        style={{ color: char.accentHex }}
                      >
                        {char.connectedMovieIds.length} Films
                      </span>
                      <span className="px-1.5 py-0.5 rounded bg-[#070C18]/75 text-[#D5DDEB] truncate max-w-[65%]">
                        {firstMovie?.phaseLabel ?? char.continuityCategory}
                      </span>
                    </div>
                  </div>

                  <div className="p-4 space-y-2">
                    <div>
                      <h3 className="font-display text-lg font-semibold text-white">
                        {char.name}
                      </h3>
                      <p className="text-xs text-[#9AA8C0] truncate">{char.alias}</p>
                    </div>
                    <p className="text-xs text-[#C1CCDF] line-clamp-2 leading-relaxed">
                      {char.summary}
                    </p>
                  </div>
                </div>

                <div className="px-4 pb-4 pt-2 border-t border-white/6 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onOpenCharacter(char.id)}
                    className="text-xs font-semibold text-[#38BDF8] hover:text-white inline-flex items-center gap-1 cursor-pointer transition-colors"
                  >
                    <span>Dossier</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        onFocusCharacter(char);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="px-2.5 py-1 rounded bg-white/6 hover:bg-white/12 text-[11px] text-[#D5DDEB] cursor-pointer transition-colors"
                    >
                      Portal View
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleFavorite(char.id)}
                      aria-label={fav ? `Remove ${char.name} from favourites` : `Add ${char.name} to favourites`}
                      className="p-1.5 rounded bg-white/6 hover:bg-white/12 text-[#D5DDEB] cursor-pointer transition-colors"
                    >
                      <Heart
                        className={`w-3.5 h-3.5 ${fav ? 'fill-[#C81E3A] text-[#C81E3A]' : ''}`}
                        aria-hidden="true"
                      />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </main>
  );
}
