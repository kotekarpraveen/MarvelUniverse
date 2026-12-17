import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CHARACTER_BY_ID,
  CHARACTERS,
  getCharacterById,
  getMovieById,
  getUniverseById,
  MOVIES,
  UNIVERSES,
} from './data';
import {
  resolveCharacterPortraitSrc,
  resolveMoviePosterSrc,
} from './data/visualAssetRegistry';
import { AudioDirector } from './engine/audio/AudioDirector';
import type {
  HoveredPortalInfo,
  MultiverseSceneManager,
  SceneDirectorConfig,
} from './engine/three/MultiverseSceneManager';
import { resolvePortalStyleVariant } from './engine/three/portalStyleVariant';
import type { PortalInstanceConfig } from './engine/three/PortalArchitecture';
import { useUserProgress } from './hooks/useUserProgress';
import { useAudioState } from './hooks/useAudioState';
const SharedSceneCanvas = lazy(() => import('./components/cinematic/SharedSceneCanvas').then((m) => ({ default: m.SharedSceneCanvas })));
import { JourneyCompass } from './components/cinematic/JourneyCompass';
import { TopNavigation } from './components/navigation/TopNavigation';
import { SiteFooter } from './components/layout/SiteFooter';
const SearchModal = lazy(() => import('./components/search/SearchModal').then((m) => ({ default: m.SearchModal })));
const CinematicHomeView = lazy(() => import('./views/CinematicHomeView').then((m) => ({ default: m.CinematicHomeView })));
const InfinityStonesView = lazy(() => import('./views/InfinityStonesView').then((m) => ({ default: m.InfinityStonesView })));
const MultiverseExplorerView = lazy(() => import('./views/MultiverseExplorerView').then((m) => ({ default: m.MultiverseExplorerView })));
const UniverseDetailView = lazy(() => import('./views/UniverseDetailView').then((m) => ({ default: m.UniverseDetailView })));
const CharacterExplorerView = lazy(() => import('./views/CharacterExplorerView').then((m) => ({ default: m.CharacterExplorerView })));
const CharacterDetailView = lazy(() => import('./views/CharacterDetailView').then((m) => ({ default: m.CharacterDetailView })));
const MovieExplorerView = lazy(() => import('./views/MovieExplorerView').then((m) => ({ default: m.MovieExplorerView })));
const SeriesExplorerView = lazy(() => import('./views/SeriesExplorerView').then((m) => ({ default: m.SeriesExplorerView })));
const MovieDetailView = lazy(() => import('./views/MovieDetailView').then((m) => ({ default: m.MovieDetailView })));
const TimelineExplorerView = lazy(() => import('./views/TimelineExplorerView').then((m) => ({ default: m.TimelineExplorerView })));
const WatchlistView = lazy(() => import('./views/WatchlistView').then((m) => ({ default: m.WatchlistView })));
const SearchResultsView = lazy(() => import('./views/SearchResultsView').then((m) => ({ default: m.SearchResultsView })));
const AboutView = lazy(() => import('./views/AboutView').then((m) => ({ default: m.AboutView })));
const RelationshipIntelligenceView = lazy(() => import('./views/RelationshipIntelligenceView').then((m) => ({ default: m.RelationshipIntelligenceView })));
const PostCreditIntelligenceView = lazy(() => import('./views/PostCreditIntelligenceView').then((m) => ({ default: m.PostCreditIntelligenceView })));
const DoomsdayPreparationView = lazy(() => import('./views/DoomsdayPreparationView').then((m) => ({ default: m.DoomsdayPreparationView })));
const DoctorDoomView = lazy(() => import('./views/DoctorDoomView').then((m) => ({ default: m.DoctorDoomView })));
const ComicsExplorerView = lazy(() => import('./views/ComicsExplorerView').then((m) => ({ default: m.ComicsExplorerView })));
import type {
  Character,
  EnvironmentPresetId,
  Movie,
  RouteState,
  SoundscapeSelection,
  TimelineMode,
  Universe,
} from './types/multiverse';


import {
  getAnalyticsConsent,
  initializeAnalytics,
  isAnalyticsConfigured,
  setAnalyticsConsent,
  trackEvent,
  trackPageView,
} from './utils/analytics';

type ConsentChoice = 'granted' | 'denied';

function AnalyticsPrivacy({ routeKey }: { routeKey: string }) {
  const [consent, setConsent] = useState<ConsentChoice | null>(() => getAnalyticsConsent());
  const [bannerOpen, setBannerOpen] = useState(false);

  useEffect(() => {
    initializeAnalytics();
    const title = routeKey.replace(/-/g, ' ');
    trackPageView(window.location.pathname + window.location.search, title);
  }, [routeKey, consent]);

  useEffect(() => {
    if (!isAnalyticsConfigured()) return;
    const click = (event: MouseEvent) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      const el = target.closest<HTMLElement>('a,button,[role="button"],[data-analytics-event]');
      if (!el) return;
      const label = (el.dataset.analyticsLabel || el.getAttribute('aria-label') || el.textContent || 'interactive_element')
        .trim().replace(/\s+/g, ' ').slice(0, 80);
      trackEvent(el.dataset.analyticsEvent || 'engagement_click', {
        element_label: label,
        element_type: el.tagName.toLowerCase(),
        page_route: routeKey,
      });
    };
    const scroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      if (max <= 0) return;
      const depth = Math.round(window.scrollY / max * 100);
      [25, 50, 75, 90].forEach((step) => {
        const key = `mv_scroll_${routeKey}_${step}`;
        if (depth >= step && !sessionStorage.getItem(key)) {
          sessionStorage.setItem(key, '1');
          trackEvent('scroll_depth', { percent_scrolled: step, page_route: routeKey });
        }
      });
    };
    document.addEventListener('click', click, true);
    window.addEventListener('scroll', scroll, { passive: true });
    return () => {
      document.removeEventListener('click', click, true);
      window.removeEventListener('scroll', scroll);
    };
  }, [routeKey]);

  useEffect(() => {
    if (!isAnalyticsConfigured()) return;
    const seen = new WeakSet<Element>();
    const observer = new IntersectionObserver((entries) => entries.forEach((entry) => {
      if (!entry.isIntersecting || seen.has(entry.target)) return;
      seen.add(entry.target);
      const section = entry.target as HTMLElement;
      trackEvent('section_view', {
        section_name: (section.dataset.analyticsSection || section.id || section.querySelector('h1,h2,h3')?.textContent || 'content_section')
          .trim().replace(/\s+/g, ' ').slice(0, 80),
        page_route: routeKey,
      });
    }), { threshold: 0.45 });
    document.querySelectorAll<HTMLElement>('[data-analytics-section], main section, main [id].analytics-section')
      .forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [routeKey]);

  const chooseConsent = (choice: ConsentChoice) => {
    setAnalyticsConsent(choice);
    setConsent(choice);
    setBannerOpen(false);
  };

  if (!isAnalyticsConfigured()) return null;

  return (
    <div className="fixed bottom-4 left-4 z-[100] max-w-[min(92vw,26rem)] text-sm">
      <button
        type="button"
        onClick={() => setBannerOpen((open) => !open)}
        className="rounded-full border border-white/15 bg-[#101522]/90 px-3 py-2 text-[11px] font-medium text-white/75 shadow-lg backdrop-blur-xl transition hover:text-white"
        aria-label="Open analytics privacy settings"
        aria-expanded={bannerOpen}
      >
        Privacy settings
      </button>
      {bannerOpen && (
        <section
          role="dialog"
          aria-label="Analytics privacy choices"
          aria-describedby="analytics-consent-description"
          className="mb-3 rounded-2xl border border-white/15 bg-[#101522]/95 p-4 text-white shadow-2xl backdrop-blur-xl"
        >
          <p className="font-semibold tracking-wide">Analytics preferences</p>
          <p id="analytics-consent-description" className="mt-2 text-xs leading-5 text-white/70">
            MARVELVERSE uses limited cookieless measurement by default. If you accept, analytics storage is enabled for more complete visit and engagement reporting. You can change this choice anytime.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" onClick={() => { chooseConsent('granted'); setBannerOpen(false); }} className="rounded-lg bg-violet-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-violet-500">
              Accept full analytics
            </button>
            <button type="button" onClick={() => { chooseConsent('denied'); setBannerOpen(false); }} className="rounded-lg border border-white/20 px-4 py-2 text-xs font-semibold text-white/90 transition hover:bg-white/10">
              Keep cookieless measurement
            </button>
          </div>
        </section>
      )}
    </div>
  );
}

function DoomsdayTransitionLoader() {
  return (
    <div className="doom-transition-loader" role="status" aria-live="polite" aria-label="Opening a new MARVELVERSE reality">
      <div className="doom-loader-vortex" aria-hidden="true">
        <span className="doom-loader-ring doom-loader-ring--outer" />
        <span className="doom-loader-ring doom-loader-ring--inner" />
        <span className="doom-loader-core" />
        <span className="doom-loader-smoke doom-loader-smoke--one" />
        <span className="doom-loader-smoke doom-loader-smoke--two" />
        <span className="doom-loader-smoke doom-loader-smoke--three" />
        <span className="doom-loader-particles" />
      </div>
      <div className="doom-loader-copy">
        <span className="doom-loader-kicker">REALITY SHIFT IN PROGRESS</span>
        <strong>MARVELVERSE</strong>
        <span className="doom-loader-date">18 DECEMBER 2026</span>
        <span className="doom-loader-tagline">THE MULTIVERSE IS COUNTING DOWN</span>
      </div>
    </div>
  );
}

export default function App() {
  const {
    progress,
    toggleWatchlist,
    toggleWatched,
    toggleFavoriteCharacter,
    setPreferredUniverse,
    recordRecentlyViewed,
    setAudioEnabled,
    setAudioMuted,
    setBackgroundMusicEnabled,
    setMoviePreviewsEnabled,
    setBackgroundVolume,
    setPreviewVolume,
    setSelectedSoundscape,
    setVisualQuality,
    setReducedMotion,
  } = useUserProgress();

  const audioState = useAudioState();
  const isAudioActive = audioState.isUnlocked && !audioState.isMuted;

  const [route, setRoute] = useState<RouteState>(() => {
    const initialView = new URLSearchParams(window.location.search).get('view');
    if (initialView === 'relationship-graph') return { name: 'relationship-graph' };
    if (initialView === 'post-credit-scenes') return { name: 'post-credit-scenes' };
    if (initialView === 'doomsday-prep') return { name: 'doomsday-prep' };
    if (initialView === 'doctor-doom') return { name: 'doctor-doom' };
    return { name: 'home' };
  });
  const [introCompleted, setIntroCompleted] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [sceneReady, setSceneReady] = useState(false);
  const [doomsdayTransitionActive, setDoomsdayTransitionActive] = useState(false);

  // Let the app shell and first route paint before loading the large WebGL/Three.js scene.
  useEffect(() => {
    let timeoutId: number | undefined;
    let idleId: number | undefined;
    const idleWindow = window as unknown as {
      requestIdleCallback?: (callback: () => void, options?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    const startScene = () => setSceneReady(true);

    if (idleWindow.requestIdleCallback) {
      idleId = idleWindow.requestIdleCallback(startScene, { timeout: 1400 });
    } else {
      timeoutId = window.setTimeout(startScene, 550);
    }

    return () => {
      if (idleId !== undefined) idleWindow.cancelIdleCallback?.(idleId);
      if (timeoutId !== undefined) window.clearTimeout(timeoutId);
    };
  }, []);
  const [hoveredPortal, setHoveredPortal] = useState<HoveredPortalInfo | null>(null);
  const [homeCharacter, setHomeCharacter] = useState<Character>(CHARACTER_BY_ID['iron-man'] ?? CHARACTERS[0]);
  const [galleryCharacter, setGalleryCharacter] = useState<Character>(CHARACTERS[0]);
  const [compassOpenSignal, setCompassOpenSignal] = useState(0);

  const sceneManagerRef = useRef<MultiverseSceneManager | null>(null);
  const transitionTimeoutRef = useRef<number | null>(null);

  useEffect(() => () => {
    if (transitionTimeoutRef.current !== null) window.clearTimeout(transitionTimeoutRef.current);
  }, []);

  // Keyboard shortcut Cmd/Ctrl + K for instant global search
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Synchronize persisted dual-channel audio preferences into AudioDirector (never triggers autoplay)
  useEffect(() => {
    AudioDirector.syncPreferences({
      audioMuted: progress.audioMuted,
      backgroundMusicEnabled: progress.backgroundMusicEnabled,
      moviePreviewsEnabled: progress.moviePreviewsEnabled,
      backgroundVolume: progress.backgroundVolume,
      previewVolume: progress.previewVolume,
      selectedSoundscape: progress.selectedSoundscape,
    });
  }, [
    progress.audioMuted,
    progress.backgroundMusicEnabled,
    progress.moviePreviewsEnabled,
    progress.backgroundVolume,
    progress.previewVolume,
    progress.selectedSoundscape,
  ]);

  // If an explicit poster tap unlocked/unmuted audio directly in AudioDirector, mirror into persisted prefs
  useEffect(() => {
    if (audioState.isUnlocked && !audioState.isMuted) {
      if (progress.audioMuted) {
        setAudioMuted(false);
      }
      if (!progress.audioEnabled) {
        setAudioEnabled(true);
      }
      if (!progress.moviePreviewsEnabled && audioState.moviePreviewsEnabled) {
        setMoviePreviewsEnabled(true);
      }
    }
  }, [
    audioState.isUnlocked,
    audioState.isMuted,
    audioState.moviePreviewsEnabled,
    progress.audioMuted,
    progress.audioEnabled,
    progress.moviePreviewsEnabled,
    setAudioMuted,
    setAudioEnabled,
    setMoviePreviewsEnabled,
  ]);

  const navigate = useCallback(
    (next: RouteState) => {
      const sameRoute =
        route.name === next.name &&
        route.id === next.id &&
        route.query === next.query &&
        route.timelineMode === next.timelineMode &&
        route.timelineCharacterId === next.timelineCharacterId;

      // Stop any active movie card preview when changing pages while background music continues seamlessly
      AudioDirector.stopMoviePreview();
      if (!sameRoute) {
        setDoomsdayTransitionActive(true);
        if (transitionTimeoutRef.current !== null) window.clearTimeout(transitionTimeoutRef.current);
        transitionTimeoutRef.current = window.setTimeout(() => {
          setDoomsdayTransitionActive(false);
          transitionTimeoutRef.current = null;
        }, progress.reducedMotion ? 180 : 920);
      }
      setRoute(next);
      setHoveredPortal(null);
      window.scrollTo({ top: 0, behavior: progress.reducedMotion ? 'auto' : 'smooth' });
    },
    [progress.reducedMotion, route],
  );

  // Record recently viewed items cleanly when opening detail views
  useEffect(() => {
    if (route.name === 'universe-detail' && route.id) {
      const u = getUniverseById(route.id);
      if (u) {
        recordRecentlyViewed({
          type: 'universe',
          id: u.id,
          title: u.name,
          subtitle: u.designation,
        });
      }
    } else if (route.name === 'character-detail' && route.id) {
      const c = getCharacterById(route.id);
      if (c) {
        recordRecentlyViewed({
          type: 'character',
          id: c.id,
          title: c.name,
          subtitle: c.continuityCategory,
        });
      }
    } else if (route.name === 'movie-detail' && route.id) {
      const m = getMovieById(route.id);
      if (m) {
        recordRecentlyViewed({
          type: 'movie',
          id: m.id,
          title: m.title,
          subtitle: `${m.releaseYear} · ${m.continuityCategory}`,
        });
      }
    }
  }, [route.name, route.id, recordRecentlyViewed]);

  const homeCharRef = useRef(homeCharacter);
  homeCharRef.current = homeCharacter;
  const galleryCharRef = useRef(galleryCharacter);
  galleryCharRef.current = galleryCharacter;
  const activeShowcaseMovieRef = useRef<Movie>(MOVIES[0]);

  // Compute the declarative 3D SceneDirector configuration for the single persistent WebGL scene
  const sceneConfig = useMemo<SceneDirectorConfig>(() => {
    if (route.name === 'home') {
      const activeChar = homeCharRef.current;
      const homeUniverse = getUniverseById(activeChar.universeId);
      return {
        mode: 'home',
        environment: activeChar.environmentPreset,
        archetype: 'cosmic-gateway',
        introOpen: !introCompleted,
        // Give the landing hero its own clear visual zone on tall phones and desktop.
        // The farther home camera keeps the animated portal from sitting underneath CTAs/posters.
        cameraPos: [
          0,
          0.25,
          window.innerWidth < 768
            ? window.innerHeight > 950
              ? 15.4
              : 13.8
            : 12.4,
        ],
        cameraLookAt: [0, 0.28, 0],
        portals: [
          {
            id: `hero-${activeChar.id}`,
            label: activeChar.name,
            sublabel: homeUniverse?.name ?? activeChar.continuityCategory,
            meta: `${activeChar.connectedMovieIds.length} connected films`,
            portraitUrl: resolveCharacterPortraitSrc(activeChar, 'w500'),
            primaryHex: activeChar.accentHex,
            secondaryHex: activeChar.secondaryHex,
            radius: 2.26,
            position: [0, 0.35, 0],
            styleVariant: resolvePortalStyleVariant(activeChar.universeId),
            entityType: 'character',
            entityId: activeChar.id,
          },
        ],
      };
    }

    if (route.name === 'universes') {
      return {
        mode: 'multiverse-nexus',
        environment: 'violet-multiverse',
        archetype: 'multiverse-nexus',
        cameraPos: [0, 1.4, 14.2],
        cameraLookAt: [0, 0.7, -2.5],
        portals: UNIVERSES.map((u) => {
          const hero = CHARACTER_BY_ID[u.featuredCharacterId] ?? CHARACTERS[0];
          const [px, py, pz] = u.visualTheme.portalPosition;
          return {
            id: `univ-${u.id}`,
            label: u.name,
            sublabel: u.designation,
            meta: `${u.movieIds.length} connected films`,
            portraitUrl: resolveCharacterPortraitSrc(hero, 'w500'),
            primaryHex: u.visualTheme.primaryHex,
            secondaryHex: u.visualTheme.secondaryHex,
            radius: u.id === 'mcu-earth-199999' ? 2.15 : 1.72,
            position: [px, py, pz],
            rotationY: px < -1 ? 0.28 : px > 1 ? -0.28 : 0,
            styleVariant: resolvePortalStyleVariant(u.id),
            entityType: 'universe',
            entityId: u.id,
          };
        }),
      };
    }

    if (route.name === 'universe-detail') {
      const u = getUniverseById(route.id) ?? UNIVERSES[0];
      const hero = CHARACTER_BY_ID[u.featuredCharacterId] ?? CHARACTERS[0];
      return {
        mode: 'universe-detail',
        environment: u.visualTheme.environment,
        archetype: u.visualTheme.archetype,
        cameraPos: [2.4, 0.6, 9.8],
        cameraLookAt: [1.5, 0.2, -1.5],
        portals: [
          {
            id: `detail-univ-${u.id}`,
            label: hero.name,
            sublabel: u.name,
            meta: `${u.movieIds.length} films`,
            portraitUrl: resolveCharacterPortraitSrc(hero, 'w500'),
            primaryHex: u.visualTheme.primaryHex,
            secondaryHex: u.visualTheme.secondaryHex,
            radius: 2.35,
            position: [3.2, 0.35, -1.8],
            rotationY: -0.25,
            styleVariant: resolvePortalStyleVariant(u.id),
            entityType: 'character',
            entityId: hero.id,
          },
        ],
      };
    }

    if (route.name === 'characters') {
      const activeGallery = galleryCharRef.current;
      const u = getUniverseById(activeGallery.universeId);
      return {
        mode: 'character-gallery',
        environment: activeGallery.environmentPreset,
        archetype: u?.visualTheme.archetype ?? 'cosmic-gateway',
        cameraPos: [0, 0.4, 8.8],
        cameraLookAt: [0, 0.2, 0],
        portals: [
          {
            id: `gallery-${activeGallery.id}`,
            label: activeGallery.name,
            sublabel: u?.designation ?? activeGallery.continuityCategory,
            meta: `${activeGallery.connectedMovieIds.length} films`,
            portraitUrl: resolveCharacterPortraitSrc(activeGallery, 'w500'),
            primaryHex: activeGallery.accentHex,
            secondaryHex: activeGallery.secondaryHex,
            radius: 2.32,
            position: [0, 0.45, 0],
            styleVariant: resolvePortalStyleVariant(activeGallery.universeId),
            entityType: 'character',
            entityId: activeGallery.id,
          },
        ],
      };
    }

    if (route.name === 'character-detail') {
      const c = getCharacterById(route.id) ?? CHARACTERS[0];
      const u = getUniverseById(c.universeId);
      return {
        mode: 'character-detail',
        environment: c.environmentPreset,
        archetype: u?.visualTheme.archetype ?? 'cosmic-gateway',
        cameraPos: [-2.2, 0.5, 10.6],
        cameraLookAt: [0, 0.2, -2.5],
        portals: [],
      };
    }

    if (route.name === 'movies') {
      const activeMov = activeShowcaseMovieRef.current ?? MOVIES[0];
      return {
        mode: 'movie-stage',
        environment: activeMov.visualExperience.environment,
        archetype: activeMov.visualExperience.archetype,
        cameraPos: [1.4, 0.4, 10.8],
        cameraLookAt: [0.5, 0.15, -2.2],
        portals: [
          {
            id: `showcase-${activeMov.id}`,
            label: activeMov.title,
            sublabel: `${activeMov.releaseYear} · ${activeMov.continuityCategory}`,
            meta: activeMov.phaseLabel,
            portraitUrl: resolveMoviePosterSrc(activeMov, 'md') ?? activeMov.featuredPortraitUrl,
            primaryHex: activeMov.visualExperience.primaryHex,
            secondaryHex: activeMov.visualExperience.accentHex,
            radius: 2.22,
            position: [3.6, 0.35, -2.2],
            rotationY: -0.28,
            styleVariant: resolvePortalStyleVariant(activeMov.universeId),
            entityType: 'movie',
            entityId: activeMov.id,
          },
        ],
      };
    }

    if (route.name === 'movie-detail') {
      const m = getMovieById(route.id) ?? MOVIES[0];
      return {
        mode: 'movie-stage',
        environment: m.visualExperience.environment,
        archetype: m.visualExperience.archetype,
        cameraPos: [1.8, 0.4, 10.4],
        cameraLookAt: [0.4, 0.1, -2.5],
        portals: [
          {
            id: `movie-${m.id}`,
            label: m.title,
            sublabel: `${m.releaseYear} · ${m.continuityCategory}`,
            meta: m.phaseLabel,
            portraitUrl: resolveMoviePosterSrc(m, 'md') ?? m.featuredPortraitUrl,
            primaryHex: m.visualExperience.primaryHex,
            secondaryHex: m.visualExperience.accentHex,
            radius: 2.15,
            position: [3.6, 0.4, -2.8],
            rotationY: -0.28,
            styleVariant: resolvePortalStyleVariant(m.universeId),
            entityType: 'movie',
            entityId: m.id,
          },
        ],
      };
    }

    if (route.name === 'timelines') {
      return {
        mode: 'timeline',
        environment:
          route.timelineMode === 'multiverse'
            ? 'violet-multiverse'
            : route.timelineMode === 'doomsday'
              ? 'dramatic-crimson'
              : route.timelineMode === 'saga'
                ? 'golden-celestial'
                : 'cosmic-blue',
        archetype: 'timeline',
        cameraPos: [0, 0.8, 11.4],
        cameraLookAt: [0, 0, -3.5],
        portals: [],
      };
    }

    if (route.name === 'infinity-stones') {
      return {
        mode: 'movie-stage',
        environment: 'celestial-cosmos',
        archetype: 'celestial-realm',
        cameraPos: [0, 0.4, 10.8],
        cameraLookAt: [0, 0, -2.5],
        portals: [],
      };
    }

    // Watchlist, Search, About share an atmospheric cosmic stage
    return {
      mode: 'movie-stage',
      environment: 'cosmic-blue',
      archetype: 'cosmic-gateway',
      cameraPos: [0, 0.4, 10.8],
      cameraLookAt: [0, 0, -2.5],
      portals: [],
    };
  }, [route.name, route.id, route.timelineMode, introCompleted]);

  // Smoothly crossfade universe soundscape when navigating across universes, movies, or characters
  const routeAudioContext = useMemo(() => {
    if (route.name === 'universe-detail' && route.id) {
      return { universeId: route.id, movie: null as Movie | null };
    }
    if (route.name === 'movie-detail' && route.id) {
      const m = getMovieById(route.id) ?? null;
      return { universeId: m?.universeId ?? null, movie: m };
    }
    if (route.name === 'character-detail' && route.id) {
      const c = getCharacterById(route.id) ?? null;
      return { universeId: c?.universeId ?? null, movie: null as Movie | null };
    }
    if (route.name === 'movies') {
      const m = activeShowcaseMovieRef.current ?? null;
      return { universeId: m?.universeId ?? null, movie: m };
    }
    return { universeId: null as string | null, movie: null as Movie | null };
  }, [route.name, route.id]);

  useEffect(() => {
    AudioDirector.crossfadeTo(
      sceneConfig.environment,
      1600,
      routeAudioContext.universeId,
      routeAudioContext.movie,
    );
  }, [sceneConfig.environment, routeAudioContext.universeId, routeAudioContext.movie]);

  const handleToggleAudio = useCallback(() => {
    if (isAudioActive) {
      AudioDirector.disable();
      setAudioMuted(true);
      setAudioEnabled(false);
    } else {
      setAudioMuted(false);
      AudioDirector.unlockAndStart({
        preset: sceneConfig.environment,
        forceUnmute: true,
      });
      setAudioEnabled(true);
    }
  }, [isAudioActive, sceneConfig.environment, setAudioMuted, setAudioEnabled]);

  const handleToggleMuteAll = useCallback(() => {
    const nextMuted = !audioState.isMuted;
    setAudioMuted(nextMuted);
    AudioDirector.setMuted(nextMuted);
    if (!nextMuted) {
      AudioDirector.unlockAndStart({
        preset: sceneConfig.environment,
        forceUnmute: true,
      });
      setAudioEnabled(true);
    } else {
      setAudioEnabled(false);
    }
  }, [audioState.isMuted, sceneConfig.environment, setAudioMuted, setAudioEnabled]);

  const handleSelectSoundscape = useCallback(
    (selection: SoundscapeSelection) => {
      setSelectedSoundscape(selection);
      if (!isAudioActive && !progress.audioMuted) {
        AudioDirector.unlockAndStart({
          soundscapeId: selection === 'auto' ? undefined : selection,
          preset: sceneConfig.environment,
          forceUnmute: false,
        });
        setAudioEnabled(true);
      }
      AudioDirector.setSoundscapeSelection(selection);
    },
    [
      isAudioActive,
      progress.audioMuted,
      sceneConfig.environment,
      setSelectedSoundscape,
      setAudioEnabled,
    ],
  );

  const [warpFlash, setWarpFlash] = useState(false);

  const triggerWarpPulse = useCallback(() => {
    if (progress.reducedMotion) return;
    setWarpFlash(true);
    window.setTimeout(() => setWarpFlash(false), 520);
  }, [progress.reducedMotion]);

  const handleSelectPortal = useCallback(
    (portal: PortalInstanceConfig) => {
      AudioDirector.playPortalCue('enter');
      const manager = sceneManagerRef.current;
      const go = () => {
        triggerWarpPulse();
        if (portal.entityType === 'universe') {
          navigate({ name: 'universe-detail', id: portal.entityId });
        } else if (portal.entityType === 'character') {
          navigate({ name: 'character-detail', id: portal.entityId });
        } else {
          navigate({ name: 'movie-detail', id: portal.entityId });
        }
      };

      if (manager) {
        manager.playDimensionalTravel(portal.position, go, portal.id);
      } else {
        go();
      }
    },
    [navigate, triggerWarpPulse],
  );

  const handleEnterMultiverseFromHome = useCallback(() => {
    // Respect persisted mute preference: never auto-unmute if user previously muted audio
    if (!progress.audioMuted && !audioState.isUnlocked) {
      const started = AudioDirector.unlockAndStart({
        preset: sceneConfig.environment,
        forceUnmute: false,
      });
      if (started) {
        setAudioEnabled(true);
      }
    }
    AudioDirector.playPortalCue('enter');
    setIntroCompleted(true);
    const manager = sceneManagerRef.current;
    if (manager) {
      manager.playDimensionalTravel([0, 0.35, 0], () => {
        triggerWarpPulse();
        navigate({ name: 'universes' });
      });
    } else {
      navigate({ name: 'universes' });
    }
  }, [
    progress.audioMuted,
    audioState.isUnlocked,
    sceneConfig.environment,
    setAudioEnabled,
    navigate,
    triggerWarpPulse,
  ]);

  const handleEnterUniverseWithTransition = useCallback(
    (universe: Universe) => {
      AudioDirector.playPortalCue('enter');
      const manager = sceneManagerRef.current;
      if (manager) {
        manager.playDimensionalTravel(
          universe.visualTheme.portalPosition,
          () => {
            triggerWarpPulse();
            navigate({ name: 'universe-detail', id: universe.id });
          },
          `univ-${universe.id}`,
        );
      } else {
        navigate({ name: 'universe-detail', id: universe.id });
      }
    },
    [navigate, triggerWarpPulse],
  );

  const handleOpenCharacterWithTransition = useCallback(
    (characterId: string) => {
      AudioDirector.playPortalCue('enter');
      const manager = sceneManagerRef.current;
      const go = () => {
        triggerWarpPulse();
        navigate({ name: 'character-detail', id: characterId });
      };
      if (manager) {
        manager.playDimensionalTravel([0, 0.35, 0], go, `gallery-${characterId}`);
      } else {
        go();
      }
    },
    [navigate, triggerWarpPulse],
  );

  const handleOpenMovieWithTransition = useCallback(
    (movieId: string) => {
      AudioDirector.playPortalCue('enter');
      const manager = sceneManagerRef.current;
      const go = () => {
        triggerWarpPulse();
        navigate({ name: 'movie-detail', id: movieId });
      };
      if (manager) {
        manager.playDimensionalTravel([1.8, 0.3, -1.5], go, `showcase-${movieId}`);
      } else {
        go();
      }
    },
    [navigate, triggerWarpPulse],
  );

  const handleNavigateBack = useCallback(
    (targetRoute: RouteState) => {
      const manager = sceneManagerRef.current;
      if (manager) {
        manager.playReverseTransition(() => navigate(targetRoute));
      } else {
        navigate(targetRoute);
      }
    },
    [navigate],
  );

  const handleHoverPortal = useCallback((info: HoveredPortalInfo | null) => {
    setHoveredPortal((prev) => {
      if (info && prev?.id !== info.id) {
        AudioDirector.playPortalCue('hover');
      }
      return info;
    });
  }, []);

  const handleActiveMovieScroll = useCallback((movie: Movie) => {
    activeShowcaseMovieRef.current = movie;
    sceneManagerRef.current?.setEnvironmentPreset(
      movie.visualExperience.environment,
      movie.visualExperience.archetype,
      movie.visualExperience.particleIntensity,
    );
    sceneManagerRef.current?.updateHeroPortal(
      resolveMoviePosterSrc(movie, 'md') ?? movie.featuredPortraitUrl,
      movie.visualExperience.primaryHex,
      movie.visualExperience.accentHex,
      {
        id: `showcase-${movie.id}`,
        label: movie.title,
        sublabel: `${movie.releaseYear} · ${movie.continuityCategory}`,
        meta: movie.phaseLabel,
        entityType: 'movie',
        entityId: movie.id,
      },
    );
    AudioDirector.crossfadeTo(
      movie.visualExperience.environment,
      Math.round((movie.audio.transitionDuration || 1.5) * 1000),
      movie.universeId,
      movie,
    );
  }, []);

  const handleMovieScrollProgress = useCallback((progress01: number) => {
    sceneManagerRef.current?.setScrollMotion(progress01);
  }, []);

  const handleTimelineEnvShift = useCallback((preset: EnvironmentPresetId) => {
    sceneManagerRef.current?.setEnvironmentPreset(preset);
    AudioDirector.crossfadeTo(preset, 1500);
  }, []);

  const handleFocusTimelineBranch = useCallback(
    (branchIndex: number, preset: EnvironmentPresetId) => {
      sceneManagerRef.current?.focusTimelineBranch(branchIndex, preset);
      AudioDirector.crossfadeTo(preset, 1500);
    },
    [],
  );

  const handleFocusHomeCharacter = useCallback((char: Character, playAudio = true) => {
    setHomeCharacter(char);
    const u = getUniverseById(char.universeId);
    sceneManagerRef.current?.setEnvironmentPreset(char.environmentPreset);
    sceneManagerRef.current?.updateHeroPortal(
      resolveCharacterPortraitSrc(char, 'w500'),
      char.accentHex,
      char.secondaryHex,
      {
        id: `hero-${char.id}`,
        label: char.name,
        sublabel: u?.name ?? char.continuityCategory,
        meta: `${char.connectedMovieIds.length} connected films`,
        entityType: 'character',
        entityId: char.id,
      },
    );
    if (playAudio) {
      AudioDirector.crossfadeTo(char.environmentPreset, 1600, char.universeId);
    }
  }, []);

  // The portal frame keeps rotating continuously; its portrait gently advances
  // through the featured heroes. Respect reduced-motion and pause background tabs.
  useEffect(() => {
    if (route.name !== 'home' || progress.reducedMotion) return;
    const rotationIds = [
      'iron-man',
      'captain-america',
      'thor',
      'spider-man',
      'black-panther',
      'scarlet-witch',
      'doctor-strange',
      'wolverine',
      'deadpool',
    ];
    let index = Math.max(0, rotationIds.indexOf(homeCharacter.id));
    const interval = window.setInterval(() => {
      if (document.hidden) return;
      index = (index + 1) % rotationIds.length;
      const next = CHARACTER_BY_ID[rotationIds[index]];
      if (next) handleFocusHomeCharacter(next, false);
    }, 5600);
    return () => window.clearInterval(interval);
  }, [route.name, progress.reducedMotion, homeCharacter.id, handleFocusHomeCharacter]);

  const handleFocusGalleryCharacter = useCallback((char: Character) => {
    setGalleryCharacter(char);
    const u = getUniverseById(char.universeId);
    sceneManagerRef.current?.setEnvironmentPreset(
      char.environmentPreset,
      u?.visualTheme.archetype ?? 'cosmic-gateway',
    );
    sceneManagerRef.current?.updateHeroPortal(
      resolveCharacterPortraitSrc(char, 'w500'),
      char.accentHex,
      char.secondaryHex,
      {
        id: `gallery-${char.id}`,
        label: char.name,
        sublabel: u?.designation ?? char.continuityCategory,
        meta: `${char.connectedMovieIds.length} films`,
        entityType: 'character',
        entityId: char.id,
      },
    );
    AudioDirector.crossfadeTo(char.environmentPreset, 1600, char.universeId);
  }, []);

  return (
    <div className="relative min-h-screen bg-[#04060B] text-[#F4F6FA]">
      <AnalyticsPrivacy routeKey={[route.name, route.id, route.timelineMode].filter(Boolean).join('/')} />
      {/* Single Persistent Shared 3D Multiverse Scene (yields GPU exclusively to Infinity Stones 3D stage when active) */}
      {sceneReady && route.name !== 'infinity-stones' ? (
        <Suspense fallback={<div aria-hidden="true" className="fixed inset-0 z-0 bg-[#04060B]" />}>
          <SharedSceneCanvas
            sceneConfig={sceneConfig}
            quality={progress.visualQuality}
            reducedMotion={progress.reducedMotion}
            sceneManagerRef={sceneManagerRef}
            onHoverPortal={handleHoverPortal}
            onSelectPortal={handleSelectPortal}
          />
        </Suspense>
      ) : (
        <div aria-hidden="true" className="fixed inset-0 z-0 bg-[#04060B]" />
      )}

      {/* Subtle Dimensional Travel Radial Threshold Pulse */}
      <div
        aria-hidden="true"
        className={`fixed inset-0 z-30 pointer-events-none transition-opacity duration-500 ${
          warpFlash ? 'opacity-100' : 'opacity-0'
        }`}
        style={{
          background:
            'radial-gradient(circle at 50% 48%, rgba(56,189,248,0.28), rgba(147,51,234,0.14) 48%, rgba(4,6,11,0.55) 100%)',
        }}
      />

      {/* Minimal Floating 3-Zone Navigation + Cinematic Audio Control Panel */}
      <TopNavigation
        currentRoute={route}
        watchlistCount={progress.watchlist.length}
        backgroundMusicEnabled={progress.backgroundMusicEnabled}
        moviePreviewsEnabled={progress.moviePreviewsEnabled}
        backgroundVolume={progress.backgroundVolume}
        previewVolume={progress.previewVolume}
        selectedSoundscape={progress.selectedSoundscape}
        onNavigate={navigate}
        onOpenSearch={() => setSearchOpen(true)}
        onEnableOrToggleMute={handleToggleAudio}
        onToggleMuteAll={handleToggleMuteAll}
        onToggleBackgroundMusic={setBackgroundMusicEnabled}
        onToggleMoviePreviews={setMoviePreviewsEnabled}
        onChangeBackgroundVolume={setBackgroundVolume}
        onChangePreviewVolume={setPreviewVolume}
        onSelectSoundscape={handleSelectSoundscape}
      />

      {/* Global Keyboard-Navigable Search Modal */}
      {searchOpen && (
        <Suspense fallback={null}>
          <SearchModal
            open={searchOpen}
            onClose={() => setSearchOpen(false)}
            onNavigate={navigate}
          />
        </Suspense>
      )}

      {doomsdayTransitionActive && <DoomsdayTransitionLoader />}

      {/* Route-Driven Views */}
      <Suspense fallback={<DoomsdayTransitionLoader />}>
      {route.name === 'home' && (
        <CinematicHomeView
          featuredCharacter={homeCharacter}
          hoveredPortal={hoveredPortal}
          reducedMotion={progress.reducedMotion}
          introCompleted={introCompleted}
          audioEnabled={isAudioActive}
          onCompleteIntro={() => setIntroCompleted(true)}
          onSelectFeaturedCharacter={handleFocusHomeCharacter}
          onEnterMultiverse={handleEnterMultiverseFromHome}
          onOpenWatchGuide={() => {
            setIntroCompleted(true);
            navigate({ name: 'timelines', timelineMode: 'guide' });
          }}
          onOpenInfinityStones={() => {
            setIntroCompleted(true);
            navigate({ name: 'infinity-stones' });
          }}
          onOpenDoomsdayPath={() => {
            setIntroCompleted(true);
            navigate({ name: 'timelines', timelineMode: 'doomsday' });
          }}
          onStartGuidedJourney={() => {
            setIntroCompleted(true);
            setCompassOpenSignal((n) => n + 1);
          }}
          onInspectCharacter={handleOpenCharacterWithTransition}
          onToggleAudio={handleToggleAudio}
        />
      )}

      {route.name === 'infinity-stones' && (
        <InfinityStonesView
          initialChapter={route.infinityChapter}
          initialStoneId={route.stoneId}
          visualQuality={progress.visualQuality}
          reducedMotion={progress.reducedMotion}
          onToggleReducedMotion={setReducedMotion}
          onOpenMovie={(movieId) => navigate({ name: 'movie-detail', id: movieId })}
          onOpenCharacter={(characterId) => navigate({ name: 'character-detail', id: characterId })}
        />
      )}

      {route.name === 'universes' && (
        <MultiverseExplorerView
          hoveredPortal={hoveredPortal}
          preferredUniverseId={progress.preferredUniverseId}
          onFocusUniversePortal={(portalId) =>
            sceneManagerRef.current?.focusPortalById(portalId)
          }
          onEnterUniverse={handleEnterUniverseWithTransition}
          onOpenUniverseById={(id) => navigate({ name: 'universe-detail', id })}
          onOpenMovie={handleOpenMovieWithTransition}
          onOpenWatchGuide={() => navigate({ name: 'timelines', timelineMode: 'guide' })}
        />
      )}

      {route.name === 'universe-detail' && (
        <UniverseDetailView
          universe={getUniverseById(route.id) ?? UNIVERSES[0]}
          isPreferred={
            progress.preferredUniverseId === (getUniverseById(route.id) ?? UNIVERSES[0]).id
          }
          watchlist={progress.watchlist}
          watched={progress.watched}
          onSetPreferred={setPreferredUniverse}
          onToggleWatchlist={toggleWatchlist}
          onBackToMultiverse={() => handleNavigateBack({ name: 'universes' })}
          onOpenUniverse={handleEnterUniverseWithTransition}
          onOpenCharacter={handleOpenCharacterWithTransition}
          onOpenMovie={handleOpenMovieWithTransition}
        />
      )}

      {route.name === 'characters' && (
        <CharacterExplorerView
          focusedCharacter={galleryCharacter}
          favoriteCharacters={progress.favoriteCharacters}
          onFocusCharacter={handleFocusGalleryCharacter}
          onOpenCharacter={handleOpenCharacterWithTransition}
          onToggleFavorite={toggleFavoriteCharacter}
        />
      )}

      {route.name === 'character-detail' && (
        <CharacterDetailView
          character={getCharacterById(route.id) ?? CHARACTERS[0]}
          isFavorite={progress.favoriteCharacters.includes(
            (getCharacterById(route.id) ?? CHARACTERS[0]).id,
          )}
          onToggleFavorite={toggleFavoriteCharacter}
          onBack={() => handleNavigateBack({ name: 'characters' })}
          onOpenUniverse={(id) => navigate({ name: 'universe-detail', id })}
          onOpenCharacter={handleOpenCharacterWithTransition}
          onOpenMovie={handleOpenMovieWithTransition}
          onOpenCharacterTimeline={(cid) =>
            navigate({
              name: 'timelines',
              timelineMode: 'character',
              timelineCharacterId: cid,
            })
          }
        />
      )}

      {route.name === 'movies' && (
        <MovieExplorerView
          watchlist={progress.watchlist}
          watched={progress.watched}
          audioEnabled={isAudioActive}
          onActiveMovieChange={handleActiveMovieScroll}
          onScrollProgress={handleMovieScrollProgress}
          onOpenMovie={handleOpenMovieWithTransition}
          onOpenCharacter={handleOpenCharacterWithTransition}
          onToggleWatchlist={toggleWatchlist}
          onToggleWatched={toggleWatched}
          onToggleAudio={handleToggleAudio}
          onOpenWatchGuide={() => navigate({ name: 'timelines', timelineMode: 'guide' })}
        />
      )}

      {route.name === 'series' && (
        <SeriesExplorerView initialQuery={route.query} onOpenCharacter={handleOpenCharacterWithTransition} />
      )}

      {route.name === 'movie-detail' && (
        <MovieDetailView
          movie={getMovieById(route.id) ?? MOVIES[0]}
          inWatchlist={progress.watchlist.includes(
            (getMovieById(route.id) ?? MOVIES[0]).id,
          )}
          isWatched={progress.watched.includes((getMovieById(route.id) ?? MOVIES[0]).id)}
          onToggleWatchlist={toggleWatchlist}
          onToggleWatched={toggleWatched}
          onBack={() => handleNavigateBack({ name: 'movies' })}
          onOpenUniverse={(id) => navigate({ name: 'universe-detail', id })}
          onOpenCharacter={handleOpenCharacterWithTransition}
          onOpenMovie={handleOpenMovieWithTransition}
          onOpenChronology={(targetMode) =>
            navigate({ name: 'timelines', timelineMode: targetMode ?? 'chronology' })
          }
        />
      )}

      {route.name === 'timelines' && (
        <TimelineExplorerView
          mode={route.timelineMode ?? 'guide'}
          initialCharacterId={route.timelineCharacterId}
          watchedMovieIds={progress.watched}
          onToggleWatched={toggleWatched}
          onChangeMode={(m: TimelineMode) =>
            setRoute((prev) => ({ ...prev, name: 'timelines', timelineMode: m }))
          }
          onShiftEnvironment={handleTimelineEnvShift}
          onFocusTimelineBranch={handleFocusTimelineBranch}
          onOpenMovie={handleOpenMovieWithTransition}
          onOpenUniverse={(id) => navigate({ name: 'universe-detail', id })}
          onOpenCharacter={handleOpenCharacterWithTransition}
        />
      )}

      {route.name === 'watchlist' && (
        <WatchlistView
          progress={progress}
          onToggleWatchlist={toggleWatchlist}
          onToggleWatched={toggleWatched}
          onToggleFavoriteCharacter={toggleFavoriteCharacter}
          onSetPreferredUniverse={setPreferredUniverse}
          onToggleAudio={handleToggleAudio}
          onToggleBackgroundMusic={setBackgroundMusicEnabled}
          onToggleMoviePreviews={setMoviePreviewsEnabled}
          onChangeBackgroundVolume={setBackgroundVolume}
          onChangePreviewVolume={setPreviewVolume}
          onSelectSoundscape={handleSelectSoundscape}
          onChangeQuality={setVisualQuality}
          onToggleReducedMotion={setReducedMotion}
          onOpenMovie={(id) => navigate({ name: 'movie-detail', id })}
          onOpenCharacter={(id) => navigate({ name: 'character-detail', id })}
          onOpenUniverse={(id) => navigate({ name: 'universe-detail', id })}
        />
      )}

      {route.name === 'search' && (
        <SearchResultsView initialQuery={route.query} onNavigate={navigate} />
      )}

      {route.name === 'relationship-graph' && (
        <RelationshipIntelligenceView
          onOpenCharacter={handleOpenCharacterWithTransition}
          onOpenMovie={handleOpenMovieWithTransition}
          onOpenUniverse={(id) => navigate({ name: 'universe-detail', id })}
        />
      )}

      {route.name === 'doomsday-prep' && (
        <DoomsdayPreparationView
          onOpenMovie={handleOpenMovieWithTransition}
          onBack={() => navigate({ name: 'timelines', timelineMode: 'doomsday' })}
        />
      )}

      {route.name === 'post-credit-scenes' && (
        <PostCreditIntelligenceView
          onOpenMovie={handleOpenMovieWithTransition}
          onOpenCharacter={handleOpenCharacterWithTransition}
        />
      )}

      {route.name === 'doctor-doom' && <DoctorDoomView onBack={() => navigate({ name: 'home' })} />}

      {route.name === 'comics' && <ComicsExplorerView />}

      {route.name === 'about' && <AboutView onNavigate={navigate} />}

      </Suspense>

      {/* Shared footer: optional one-time support, visually separated from the cinematic hero. */}
      <SiteFooter />

      {/* Collapsible 7-Stage First-Time User Journey & Multiverse Orientation Compass */}
      <JourneyCompass
        currentRoute={route}
        introCompleted={introCompleted}
        homeCharacter={homeCharacter}
        galleryCharacter={galleryCharacter}
        watchedCount={progress.watched.length}
        watchlistCount={progress.watchlist.length}
        openSignal={compassOpenSignal}
        onNavigate={navigate}
        onEnterMultiverse={handleEnterMultiverseFromHome}
      />
    </div>
  );
}
