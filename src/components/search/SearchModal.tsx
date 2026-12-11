import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Search, X } from 'lucide-react';
import {
  CHARACTER_BY_ID,
  MOVIE_BY_ID,
  SEARCH_SUGGESTIONS,
  searchMultiverse,
  type SearchCategory,
  type SearchResultItem,
} from '../../data';
import { resolveCharacterPortraitSrc } from '../../data/visualAssetRegistry';
import { MoviePosterFrame } from '../ui/MoviePosterFrame';
import { ResilientPortrait } from '../ui/ResilientPortrait';
import { portalVars } from '../../utils/portalStyle';
import type { RouteState } from '../../types/multiverse';

interface SearchModalProps {
  open: boolean;
  onClose: () => void;
  onNavigate: (route: RouteState) => void;
}

const CATEGORIES: { id: SearchCategory; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'stones', label: 'Infinity Stones' },
  { id: 'characters', label: 'Characters' },
  { id: 'movies', label: 'Movies' },
  { id: 'series', label: 'Series' },
  { id: 'universes', label: 'Universes' },
  { id: 'sagas', label: 'Sagas' },
  { id: 'events', label: 'Events' },
];

export function SearchModal({ open, onClose, onNavigate }: SearchModalProps) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<SearchCategory>('all');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const results = useMemo(
    () => searchMultiverse(query, category),
    [query, category],
  );

  useEffect(() => {
    if (open) {
      setSelectedIndex(0);
      window.setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [open]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query, category]);

  if (!open) return null;

  const activateResult = (item: SearchResultItem) => {
    onClose();
    if (item.routeName === 'series') {
      onNavigate({ name: 'series', query: item.title });
    } else if (item.routeName === 'timelines') {
      onNavigate({ name: 'timelines', timelineMode: item.timelineMode });
    } else if (item.routeName === 'infinity-stones') {
      onNavigate({
        name: 'infinity-stones',
        stoneId: item.stoneId,
        infinityChapter: item.infinityChapter,
      });
    } else {
      onNavigate({ name: item.routeName, id: item.targetId });
    }
  };

  const openFullSearchPage = () => {
    onClose();
    onNavigate({ name: 'search', query });
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      onClose();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((i) => (results.length ? (i + 1) % results.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((i) =>
        results.length ? (i - 1 + results.length) % results.length : 0,
      );
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (results[selectedIndex]) {
        activateResult(results[selectedIndex]);
      } else if (query.trim()) {
        openFullSearchPage();
      }
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 px-4 bg-[#020409]/85"
      role="dialog"
      aria-modal="true"
      aria-label="Global Multiverse Search"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-xl bg-[#090F1D] border border-white/12 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        {/* Input Row */}
        <div className="flex items-center gap-3 px-5 py-4 border-b border-white/10">
          <Search className="w-5 h-5 text-[#38BDF8] shrink-0" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search characters, films, series, universes, sagas, or timeline events..."
            className="flex-1 bg-transparent text-white placeholder-[#7C8AA3] text-base focus:outline-none"
            aria-label="Search query"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="text-xs text-[#A8B3C7] hover:text-white px-2 py-1 cursor-pointer"
            >
              Clear
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-md text-[#A8B3C7] hover:text-white hover:bg-white/5 cursor-pointer"
            aria-label="Close search"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex items-center gap-1.5 px-5 py-3 border-b border-white/8 overflow-x-auto">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategory(cat.id)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                category === cat.id
                  ? 'bg-[#38BDF8]/20 text-white border border-[#38BDF8]/50'
                  : 'text-[#A8B3C7] hover:text-white hover:bg-white/5 border border-transparent'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* Results / Suggestions */}
        <div className="max-h-[55vh] overflow-y-auto p-4">
          {!query.trim() ? (
            <div className="space-y-4 py-2">
              <p className="text-xs font-medium text-[#8B98B0] px-1">
                Suggested Dimensional Queries
              </p>
              <div className="flex flex-wrap gap-2 px-1">
                {SEARCH_SUGGESTIONS.map((term) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() => setQuery(term)}
                    className="px-3 py-1.5 text-xs text-[#D5DDEB] bg-white/5 hover:bg-[#38BDF8]/15 hover:text-white rounded-md border border-white/8 transition-colors cursor-pointer"
                  >
                    {term}
                  </button>
                ))}
              </div>
            </div>
          ) : results.length === 0 ? (
            <div className="py-10 text-center space-y-2">
              <p className="text-sm text-white font-medium">
                No matching records found for “{query}”
              </p>
              <p className="text-xs text-[#8B98B0]">
                Try searching for a continuity (Earth-10005), a director (Sam Raimi), or a hero (Doctor Strange).
              </p>
            </div>
          ) : (
            <ul role="listbox" className="space-y-1">
              {results.slice(0, 8).map((item, idx) => {
                const charHit =
                  item.category === 'characters' && item.targetId
                    ? CHARACTER_BY_ID[item.targetId]
                    : undefined;
                const movieHit =
                  item.category === 'movies' && item.targetId
                    ? MOVIE_BY_ID[item.targetId]
                    : undefined;
                const primaryHex =
                  item.accentHex ??
                  movieHit?.visualExperience.primaryHex ??
                  charHit?.accentHex ??
                  '#38BDF8';
                const secondaryHex =
                  movieHit?.visualExperience.accentHex ??
                  charHit?.secondaryHex ??
                  item.accentHex ??
                  '#E2B76E';
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => activateResult(item)}
                      onMouseEnter={() => setSelectedIndex(idx)}
                      style={portalVars(primaryHex, secondaryHex)}
                      className={`portal-realm-row group w-full flex items-center justify-between gap-4 px-4 py-2.5 rounded-lg text-left cursor-pointer ${
                        idx === selectedIndex
                          ? 'bg-[#38BDF8]/14 border border-[#38BDF8]/35'
                          : 'border border-transparent'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {charHit && (
                          <ResilientPortrait
                            src={resolveCharacterPortraitSrc(charHit, 'w185')}
                            alt={charHit.imageAlt || charHit.name}
                            accentHex={charHit.accentHex}
                            fallbackTitle={charHit.name}
                            imgClassName="portal-portrait-img w-full h-full object-cover object-[50%_18%]"
                            className="w-9 h-9 rounded-full shrink-0 border border-white/15"
                          />
                        )}
                        {movieHit && (
                          <div className="w-7 shrink-0">
                            <MoviePosterFrame
                              movie={movieHit}
                              size="xs"
                              showLicenseFooter={false}
                              enableAudioPreview={false}
                            />
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 text-sm font-semibold text-white truncate">
                            <span>{item.title}</span>
                          </div>
                          <p className="text-xs text-[#A8B3C7] truncate mt-0.5">
                            {item.subtitle} · {item.meta}
                          </p>
                        </div>
                      </div>
                      <span className="text-[11px] font-mono-tabular text-[#8B98B0] capitalize shrink-0">
                        {item.category}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Footer Action */}
        <div className="flex items-center justify-between px-5 py-3 border-t border-white/8 bg-[#060A14] text-xs text-[#8B98B0]">
          <span>Use ↑ ↓ to navigate · Enter to open · Esc to close</span>
          {query.trim() && (
            <button
              type="button"
              onClick={openFullSearchPage}
              className="flex items-center gap-1.5 text-[#38BDF8] hover:text-white font-medium cursor-pointer"
            >
              <span>All {results.length} results</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
