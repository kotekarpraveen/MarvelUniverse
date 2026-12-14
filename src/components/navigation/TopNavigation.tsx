import { useState } from 'react';
import { Bookmark, Menu, Search, X, Gem, BookOpen, Globe2, Film, Tv, Users, Network, Shield, Zap, Clapperboard, Info } from 'lucide-react';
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

const navIcons = [Gem, BookOpen, Globe2, Film, Tv, Users, Network, Shield, Zap, Clapperboard, Info];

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

  const primaryItems = NAV_ITEMS.filter((item) =>
    ['timelines', 'universes', 'movies', 'series', 'characters'].includes(item.route),
  );
  const secondaryItems = NAV_ITEMS.filter((item) => !primaryItems.includes(item));

  const navigateToItem = (item: (typeof NAV_ITEMS)[number]) => {
    setMobileOpen(false);
    onNavigate(
      item.defaultTimelineMode
        ? { name: item.route, timelineMode: item.defaultTimelineMode }
        : { name: item.route },
    );
  };

  return (
    <>
    <header className="fixed top-0 inset-x-0 z-40 pointer-events-auto border-b border-white/10 bg-[#04060B]/85 backdrop-blur-2xl">
      <div className="mx-auto flex min-h-16 max-w-[1600px] items-center gap-3 px-4 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={() => {
            setMobileOpen(false);
            onNavigate({ name: 'home' });
          }}
          className="shrink-0 whitespace-nowrap font-display text-base font-semibold tracking-[0.14em] text-white transition-colors hover:text-[#38BDF8] sm:text-lg xl:text-xl"
          aria-label="MARVELVERSE Home"
        >
          MARVELVERSE
        </button>

        <nav
          aria-label="Primary navigation"
          className="hidden"
        >
          {primaryItems.map((item) => {
            const active = isActive(item.route);
            return (
              <button
                key={item.route}
                type="button"
                onClick={() => navigateToItem(item)}
                aria-current={active ? 'page' : undefined}
                className={`relative shrink-0 whitespace-nowrap py-2 text-[11px] font-medium tracking-wide transition-colors 2xl:text-xs ${
                  active ? 'text-white' : 'text-[#A8B3C7] hover:text-white'
                }`}
              >
                {item.label}
                {active && <span className="absolute inset-x-0 -bottom-0.5 h-px bg-[#38BDF8]" aria-hidden="true" />}
              </button>
            );
          })}

          <div className="relative shrink-0">
            <button
              type="button"
              onClick={() => setMobileOpen((open) => !open)}
              aria-expanded={mobileOpen}
              aria-haspopup="menu"
              className={`inline-flex items-center gap-1 whitespace-nowrap rounded-md px-2.5 py-2 text-[11px] font-medium tracking-wide transition-colors 2xl:text-xs ${
                secondaryItems.some((item) => isActive(item.route)) || mobileOpen
                  ? 'bg-[#38BDF8]/10 text-white'
                  : 'text-[#A8B3C7] hover:bg-white/5 hover:text-white'
              }`}
            >
              Explore More
              <span aria-hidden="true" className={`transition-transform duration-200 ${mobileOpen ? 'rotate-180' : ''}`}>⌄</span>
            </button>
            {mobileOpen && (
              <div
                role="menu"
                className="absolute right-0 top-full z-50 mt-3 min-w-56 overflow-hidden rounded-xl border border-white/10 bg-[#080D18]/95 p-2 shadow-2xl shadow-black/50 backdrop-blur-2xl"
              >
                {secondaryItems.map((item) => (
                  <button
                    key={item.route}
                    type="button"
                    role="menuitem"
                    onClick={() => navigateToItem(item)}
                    className={`block w-full rounded-lg px-3 py-2.5 text-left text-xs transition-colors ${
                      isActive(item.route)
                        ? 'bg-[#38BDF8]/12 text-[#7DD3FC]'
                        : 'text-[#D5DDEB] hover:bg-white/5 hover:text-white'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </nav>

        <div className="ml-auto flex shrink-0 items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={onOpenSearch}
            className="flex h-9 w-9 items-center justify-center rounded-md border border-white/10 bg-[#0B1120]/85 text-[#D5DDEB] transition-colors hover:border-[#38BDF8]/60 hover:text-white sm:h-10 sm:w-auto sm:justify-start sm:gap-2 sm:px-3"
            aria-label="Search multiverse"
            title="Search (⌘K)"
          >
            <Search className="h-3.5 w-3.5 text-[#38BDF8]" aria-hidden="true" />
            <span className="hidden text-xs sm:inline">Search</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onNavigate({ name: 'watchlist' });
            }}
            className={`flex h-9 items-center justify-center gap-1.5 rounded-md border px-2 text-xs transition-colors sm:h-10 sm:px-3 ${
              currentRoute.name === 'watchlist'
                ? 'border-[#38BDF8]/70 bg-[#38BDF8]/15 text-white'
                : 'border-white/10 bg-[#0B1120]/85 text-[#D5DDEB] hover:border-white/25 hover:text-white'
            }`}
            aria-label={`Watchlist and preferences (${watchlistCount} saved)`}
          >
            <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Watchlist</span>
            {watchlistCount > 0 && <span className="font-mono-tabular text-[11px] text-[#38BDF8]">{watchlistCount}</span>}
          </button>

          <div className="hidden sm:block">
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
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen((open) => !open)}
            className="flex h-9 w-9 items-center justify-center rounded-md border border-white/10 bg-[#0B1120]/90 text-white transition-colors hover:border-[#38BDF8]/50 xl:hidden sm:h-10 sm:w-10"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            aria-controls="mobile-primary-navigation"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div
          id="mobile-primary-navigation"
          className="xl:hidden max-h-[calc(100dvh-4rem)] overflow-y-auto border-t border-white/10 bg-[#060913]/98 px-5 py-3 shadow-2xl backdrop-blur-2xl"
        >
          {[...primaryItems, ...secondaryItems].map((item) => (
            <button
              key={item.route}
              type="button"
              onClick={() => navigateToItem(item)}
              aria-current={isActive(item.route) ? 'page' : undefined}
              className={`block w-full border-b border-white/5 py-3 text-left text-sm font-medium transition-colors ${
                isActive(item.route) ? 'text-[#7DD3FC]' : 'text-[#D5DDEB] hover:text-white'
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
            className="block w-full py-3 text-left text-sm font-medium text-[#D5DDEB]"
          >
            Watchlist & Preferences ({watchlistCount})
          </button>
        </div>
      )}
    </header>
      <aside aria-label="Multiverse navigation dock" className="fixed right-3 top-1/2 z-50 hidden w-[184px] -translate-y-1/2 overflow-hidden rounded-2xl border border-emerald-300/25 bg-[#04110D]/80 p-2 shadow-[0_0_22px_rgba(16,185,129,0.16),inset_0_0_24px_rgba(16,185,129,0.08)] backdrop-blur-2xl xl:block 2xl:right-5 2xl:w-[196px]">
        <div aria-hidden="true" className="pointer-events-none absolute -inset-8 animate-pulse rounded-full bg-[radial-gradient(ellipse_at_70%_20%,rgba(52,211,153,0.20),transparent_58%),radial-gradient(ellipse_at_15%_85%,rgba(16,185,129,0.14),transparent_55%)] blur-2xl motion-reduce:animate-none" />
        <div className="relative mb-2 border-b border-emerald-300/15 px-2 pb-2">
          <div className="text-[9px] font-semibold uppercase tracking-[0.22em] text-emerald-200/80">Multiverse</div>
          <div className="text-[11px] font-bold tracking-[0.16em] text-emerald-50">CONTROL DOCK</div>
        </div>
        <nav className="relative flex flex-col gap-0.5" aria-label="Explore Marvelverse">
          {NAV_ITEMS.map((item, index) => {
            const Icon = navIcons[index];
            const active = isActive(item.route);
            return (
              <button key={item.route} type="button" onClick={() => navigateToItem(item)} aria-current={active ? 'page' : undefined}
                className={`group flex min-h-[30px] w-full items-center gap-2 rounded-lg border px-2 text-left text-[10px] font-medium transition-all duration-300 hover:-translate-x-0.5 hover:border-emerald-300/35 hover:bg-emerald-300/10 hover:text-emerald-50 2xl:min-h-[32px] 2xl:text-[11px] ${
                  active ? 'border-emerald-300/35 bg-emerald-300/12 text-emerald-100 shadow-[inset_2px_0_0_rgba(110,231,183,0.9)]' : 'border-transparent text-emerald-50/75'
                }`}>
                <Icon className={`h-3.5 w-3.5 shrink-0 ${active ? 'text-emerald-200' : 'text-emerald-400/75'}`} aria-hidden="true" />
                <span className="min-w-0 flex-1 truncate">{item.label}</span>
                {active && <span className="h-1 w-1 shrink-0 rounded-full bg-emerald-200 shadow-[0_0_7px_rgba(110,231,183,0.9)]" />}
              </button>
            );
          })}
        </nav>
        <div className="relative mt-2 h-px bg-gradient-to-r from-transparent via-emerald-300/30 to-transparent" />
      </aside>
    </>
  );
}
