import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
import {
  resolvePortalStyleVariant,
  type PortalInstanceConfig,
} from './engine/three/PortalArchitecture';
import { useUserProgress } from './hooks/useUserProgress';
import { SharedSceneCanvas } from './components/cinematic/SharedSceneCanvas';
import { JourneyCompass } from './components/cinematic/JourneyCompass';
import { TopNavigation } from './components/navigation/TopNavigation';
import { SearchModal } from './components/search/SearchModal';
import { CinematicHomeView } from './views/CinematicHomeView';
import { MultiverseExplorerView } from './views/MultiverseExplorerView';
import { UniverseDetailView } from './views/UniverseDetailView';
import { CharacterExplorerView } from './views/CharacterExplorerView';
import { CharacterDetailView } from './views/CharacterDetailView';
import { MovieExplorerView } from './views/MovieExplorerView';
import { MovieDetailView } from './views/MovieDetailView';
import { TimelineExplorerView } from './views/TimelineExplorerView';
import { WatchlistView } from './views/WatchlistView';
import { SearchResultsView } from './views/SearchResultsView';
import { AboutView } from './views/AboutView';
import type {
  Character,
  EnvironmentPresetId,
  Movie,
  RouteState,
  TimelineMode,
  Universe,
} from './types/multiverse';

export default function App() {
  const {
    progress,
    toggleWatchlist,
    toggleWatched,
    toggleFavoriteCharacter,
    setPreferredUniverse,
    recordRecentlyViewed,
    setAudioEnabled,
    setAudioVolume,
    setVisualQuality,
    setReducedMotion,
  } = useUserProgress();

  const [route, setRoute] = useState<RouteState>({ name: 'home' });
  const [introCompleted, setIntroCompleted] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [hoveredPortal, setHoveredPortal] = useState<HoveredPortalInfo | null>(null);
  const [homeCharacter, setHomeCharacter] = useState<Character>(CHARACTERS[0]);
  const [galleryCharacter, setGalleryCharacter] = useState<Character>(CHARACTERS[0]);
  const [compassOpenSignal, setCompassOpenSignal] = useState(0);

  const sceneManagerRef = useRef<MultiverseSceneManager | null>(null);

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

  // Synchronize audio volume
  useEffect(() => {
    AudioDirector.setVolume(progress.audioVolume);
  }, [progress.audioVolume]);

  const navigate = useCallback(
    (next: RouteState) => {
      setRoute(next);
      setHoveredPortal(null);
      window.scrollTo({ top: 0, behavior: progress.reducedMotion ? 'auto' : 'smooth' });
    },
    [progress.reducedMotion],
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
        cameraPos: [0, 0.25, 10.6],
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

  // Smoothly crossfade Web Audio when environment preset changes across routes
  useEffect(() => {
    AudioDirector.crossfadeTo(sceneConfig.environment, 1800);
  }, [sceneConfig.environment]);

  const handleToggleAudio = useCallback(() => {
    if (progress.audioEnabled) {
      AudioDirector.disable();
      setAudioEnabled(false);
    } else {
      AudioDirector.setVolume(progress.audioVolume);
      AudioDirector.enable(sceneConfig.environment);
      setAudioEnabled(true);
    }
  }, [progress.audioEnabled, progress.audioVolume, sceneConfig.environment, setAudioEnabled]);

  const handlePreviewSoundscape = useCallback(
    (preset: EnvironmentPresetId) => {
      AudioDirector.setVolume(progress.audioVolume);
      if (!progress.audioEnabled) {
        AudioDirector.enable(preset);
        setAudioEnabled(true);
      } else {
        AudioDirector.crossfadeTo(preset, 1200);
      }
      sceneManagerRef.current?.setEnvironmentPreset(preset);
    },
    [progress.audioEnabled, progress.audioVolume, setAudioEnabled],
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
  }, [navigate, triggerWarpPulse]);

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

  const handleFocusHomeCharacter = useCallback((char: Character) => {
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
    AudioDirector.crossfadeTo(char.environmentPreset, 1600);
  }, []);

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
    AudioDirector.crossfadeTo(char.environmentPreset, 1600);
  }, []);

  return (
    <div className="relative min-h-screen bg-[#04060B] text-[#F4F6FA]">
      {/* Single Persistent Shared 3D Multiverse Scene */}
      <SharedSceneCanvas
        sceneConfig={sceneConfig}
        quality={progress.visualQuality}
        reducedMotion={progress.reducedMotion}
        sceneManagerRef={sceneManagerRef}
        onHoverPortal={handleHoverPortal}
        onSelectPortal={handleSelectPortal}
      />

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

      {/* Minimal Floating 3-Zone Navigation */}
      <TopNavigation
        currentRoute={route}
        watchlistCount={progress.watchlist.length}
        audioEnabled={progress.audioEnabled}
        onNavigate={navigate}
        onOpenSearch={() => setSearchOpen(true)}
        onToggleAudio={handleToggleAudio}
      />

      {/* Global Keyboard-Navigable Search Modal */}
      <SearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        onNavigate={navigate}
      />

      {/* Route-Driven Views */}
      {route.name === 'home' && (
        <CinematicHomeView
          featuredCharacter={homeCharacter}
          hoveredPortal={hoveredPortal}
          reducedMotion={progress.reducedMotion}
          introCompleted={introCompleted}
          audioEnabled={progress.audioEnabled}
          onCompleteIntro={() => setIntroCompleted(true)}
          onSelectFeaturedCharacter={handleFocusHomeCharacter}
          onEnterMultiverse={handleEnterMultiverseFromHome}
          onOpenWatchGuide={() => {
            setIntroCompleted(true);
            navigate({ name: 'timelines', timelineMode: 'guide' });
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
          audioEnabled={progress.audioEnabled}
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
          onChangeVolume={setAudioVolume}
          onPreviewSoundscape={handlePreviewSoundscape}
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

      {route.name === 'about' && <AboutView onNavigate={navigate} />}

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
