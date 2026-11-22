import { useMemo, useState } from 'react';
import { ArrowRight, Heart } from 'lucide-react';
import { CHARACTERS, UNIVERSE_BY_ID } from '../data';
import { ResilientPortrait } from '../components/ui/ResilientPortrait';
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
];

export function CharacterExplorerView({
  focusedCharacter,
  favoriteCharacters,
  onFocusCharacter,
  onOpenCharacter,
  onToggleFavorite,
}: CharacterExplorerViewProps) {
  const [filter, setFilter] = useState<'All' | ContinuityCategory>('All');

  const filteredCharacters = useMemo(() => {
    if (filter === 'All') return CHARACTERS;
    return CHARACTERS.filter((c) => c.continuityCategory === filter);
  }, [filter]);

  const activeUniverse = UNIVERSE_BY_ID[focusedCharacter.universeId];
  const isFav = favoriteCharacters.includes(focusedCharacter.id);

  return (
    <main className="relative z-10 min-h-screen flex flex-col justify-between pt-20 pb-6 px-4 sm:px-8 pointer-events-none">
      {/* Top Framing & Continuity Filter Bar */}
      <div className="mx-auto w-full max-w-[1360px] flex flex-col md:flex-row md:items-end justify-between gap-4 pointer-events-auto">
        <div>
          <p className="text-xs tracking-[0.22em] uppercase text-[#E2B76E]">
            Portrait-Led Dimensional Gallery
          </p>
          <h1 className="font-display text-2xl sm:text-4xl font-semibold text-white tracking-wider mt-1">
            Multiverse Characters
          </h1>
        </div>

        <div
          className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0"
          role="tablist"
          aria-label="Filter characters by continuity"
        >
          {FILTERS.map((cat) => (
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
              {cat === 'All' ? 'All Continuities' : cat}
            </button>
          ))}
        </div>
      </div>

      {/* Bottom Spatial Character Dock — Keeps the Central 3D Character Portal Clear */}
      <div className="mx-auto w-full max-w-[1160px] space-y-4 pointer-events-auto">
        {/* Focused Character Spotlight Bar */}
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
              {focusedCharacter.name}
            </h2>
            <p className="text-xs sm:text-sm text-[#C1CCDF] max-w-2xl line-clamp-2">
              {focusedCharacter.summary}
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
              <span>Open Character Dossier</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Interactive Portrait Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {filteredCharacters.map((char) => {
            const active = char.id === focusedCharacter.id;
            return (
              <button
                key={char.id}
                type="button"
                onClick={() => onFocusCharacter(char)}
                onDoubleClick={() => onOpenCharacter(char.id)}
                className={`group rounded-xl overflow-hidden text-left border transition-all cursor-pointer bg-[#070C18]/92 ${
                  active
                    ? 'border-[#38BDF8] ring-1 ring-[#38BDF8]/40'
                    : 'border-white/10 hover:border-white/30'
                }`}
              >
                <div className="relative h-24 sm:h-28 w-full">
                  <ResilientPortrait
                    src={char.portraitUrl}
                    alt={char.name}
                    accentHex={char.accentHex}
                    fallbackTitle={char.name}
                    className="w-full h-full"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#050811] via-[#050811]/30 to-transparent" />
                  <div className="absolute bottom-2 inset-x-2.5">
                    <div className="font-display text-xs font-semibold text-white truncate">
                      {char.name}
                    </div>
                    <div className="text-[10px] text-[#A8B3C7] truncate">
                      {char.connectedMovieIds.length} films
                    </div>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </main>
  );
}
