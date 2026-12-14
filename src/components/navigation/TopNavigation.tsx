import { useState } from 'react';
import { Bookmark, Menu, Search, X } from 'lucide-react';
import { AudioControlPanel } from '../audio/AudioControlPanel';
import type {
  RouteName,
  RouteState,
  SoundscapeSelection,
} from '../../types/multiverse';

interface TopNavigationProps {
  currentRoute: RouteState;
  watchlistCount: number;
  backgroundMusicEnabled: boolean;
  moviePreviewsEnabled: boolean;
  backgroundVolume: number;
  previewVolume: number;
  selectedSoundscape: SoundscapeSelection;
  onNavigate: (route: RouteState) => void;
  onOpenSearch: () => void;
  onEnableOrToggleMute: () => void;
  onToggleMuteAll: () => void;
  onToggleBackgroundMusic: (enabled: boolean) => void;
  onToggleMoviePreviews: (enabled: boolean) => void;
  onChangeBackgroundVolume: (volume: number) => void;
  onChangePreviewVolume: (volume: number) => void;
  onSelectSoundscape: (selection: SoundscapeSelection) => void;
}

const NAV_ITEMS: {
  label: string;
  route: RouteName;
  defaultTimelineMode?: 'guide';
}[] = [
  { label: 'Infinity Stones', route: 'infinity-stones' },
  { label: 'Watch Guide', route: 'timelines', defaultTimelineMode: 'guide' },
  { label: 'Universes', route: 'universes' },
  { label: 'Movies', route: 'movies' },
  { label: 'Series', route: 'series' },
  { label: 'Characters', route: 'characters' },
  { label: 'Relationship Graph', route: 'relationship-graph' },
  { label: 'Doomsday Prep', route: 'doomsday-prep' },
  { label: 'Doctor Doom', route: 'doctor-doom' },
  { label: 'Post-Credit Scenes', route: 'post-credit-scenes' },
  { label: 'About', route: 'about' },
];

export function TopNavigation({
  currentRoute,
  watchlistCount,
  backgroundMusicEnabled,
  moviePreviewsEnabled,
  backgroundVolume,
  previewVolume,
  selectedSoundscape,
  onNavigate,
  onOpenSearch,
  onEnableOrToggleMute,
  onToggleMuteAll,
  onToggleBackgroundMusic,
  onToggleMoviePreviews,
  onChangeBackgroundVolume,
  onChangePreviewVolume,
  onSelectSoundscape,
}: TopNavigationProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const isActive = (route: RouteName) => {
    if (route === 'universes') {
      return (
        currentRoute.name === 'universes' ||
        currentRoute.name === 'universe-detail'
      );
    }
    if (route === 'characters') {
      return (
        currentRoute.name === 'characters' ||
        currentRoute.name === 'character-detail'
      );
    }
    if (route === 'movies') {
      return (
        currentRoute.name === 'movies' || currentRoute.name === 'movie-detail'
      );
    }
    return currentRoute.name === route;
  };

  return (
    <header className="fixed top-0 inset-x-0 z-40 pointer-events-auto border-b border-white/10 bg-[#04060B]/90 backdrop-blur-xl">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
        {/* Primary row: brand and utility controls */}
        <div className="min-h-16 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onNavigate({ name: 'home' });
            }}
            className="font-display text-base sm:text-xl font-semibold tracking-[0.14em] sm:tracking-[0.22em] text-white hover:text-[#38BDF8] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            aria-label="MARVELVERSE Home"
          >
            MARVELVERSE
          </button>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenSearch}
              className="w-9 h-9 sm:w-auto sm:h-10 sm:px-3 flex items-center justify-center sm:justify-start gap-2 rounded-md text-xs font-medium text-[#D5DDEB] bg-[#0B1120]/85 border border-white/10 hover:border-[#38BDF8]/60 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              aria-label="Search multiverse"
              title="Search (⌘K)"
            >
              <Search className="w-3.5 h-3.5 text-[#38BDF8]" aria-hidden="true" />
              <span className="hidden sm:inline">Search</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate({ name: 'watchlist' })}
              className={`h-9 px-2 sm:h-10 sm:px-3 flex items-center justify-center gap-1 sm:gap-1.5 rounded-md text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                currentRoute.name === 'watchlist'
                  ? 'bg-[#38BDF8]/18 border-[#38BDF8]/70 text-white'
                  : 'bg-[#0B1120]/85 border-white/10 text-[#D5DDEB] hover:border-white/25 hover:text-white'
              }`}
              aria-label={`Watchlist and preferences (${watchlistCount} saved)`}
            >
              <Bookmark className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Watchlist</span>
              {watchlistCount > 0 && (
                <span className="font-mono-tabular text-[11px] text-[#38BDF8]">{watchlistCount}</span>
              )}
            </button>

            <AudioControlPanel
              backgroundMusicEnabled={backgroundMusicEnabled}
              moviePreviewsEnabled={moviePreviewsEnabled}
              backgroundVolume={backgroundVolume}
              previewVolume={previewVolume}
              selectedSoundscape={selectedSoundscape}
              onEnableOrToggleMute={onEnableOrToggleMute}
              onToggleMuteAll={onToggleMuteAll}
              onToggleBackgroundMusic={onToggleBackgroundMusic}
              onToggleMoviePreviews={onToggleMoviePreviews}
              onChangeBackgroundVolume={onChangeBackgroundVolume}
              onChangePreviewVolume={onChangePreviewVolume}
              onSelectSoundscape={onSelectSoundscape}
            />

            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              className="xl:hidden w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center rounded-md bg-[#0B1120]/90 border border-white/10 text-white shrink-0 cursor-pointer"
              aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={mobileOpen}
              aria-controls="mobile-primary-navigation"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Full-width desktop navigation row; enough room for every destination */}
        <nav
          aria-label="Primary Multiverse Navigation"
          className="hidden xl:flex min-h-11 flex-wrap items-center justify-center gap-x-5 2xl:gap-x-7 gap-y-2 border-t border-white/5 py-2 text-xs 2xl:text-sm font-medium tracking-wide"
        >
          {NAV_ITEMS.map((item) => {
            const active = isActive(item.route);
            return (
              <button
                key={item.route}
                type="button"
                onClick={() =>
                  onNavigate(
                    item.defaultTimelineMode
                      ? { name: item.route, timelineMode: item.defaultTimelineMode }
                      : { name: item.route },
                  )
                }
                aria-current={active ? 'page' : undefined}
                className={`relative py-1 whitespace-nowrap transition-colors cursor-pointer ${
                  active ? 'text-white' : 'text-[#A8B3C7] hover:text-white'
                }`}
              >
                {item.label}
                {active && (
                  <span
                    className="absolute left-0 right-0 -bottom-0.5 h-[1.5px] bg-[#38BDF8]"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Tablet and mobile navigation drawer */}
      {mobileOpen && (
        <div id="mobile-primary-navigation" className="xl:hidden max-h-[calc(100dvh-4rem)] overflow-y-auto bg-[#060913]/98 border-t border-white/10 px-6 py-4 space-y-1 shadow-2xl">
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onNavigate({ name: 'home' });
            }}
            className="w-full text-left py-3 text-base font-medium text-white border-b border-white/5"
          >
            Home
          </button>
          {NAV_ITEMS.map((item) => (
            <button
              key={item.route}
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onNavigate(
                  item.defaultTimelineMode
                    ? { name: item.route, timelineMode: item.defaultTimelineMode }
                    : { name: item.route },
                );
              }}
              className={`w-full text-left py-3 text-base font-medium border-b border-white/5 ${
                isActive(item.route) ? 'text-[#38BDF8]' : 'text-[#D5DDEB]'
              }`}
            >
              {item.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onNavigate({ name: 'watchlist' });
            }}
            className="w-full text-left py-3 text-base font-medium text-[#D5DDEB]"
          >
            Watchlist & Preferences ({watchlistCount})
          </button>
        </div>
      )}
    </header>
  );
}
