export type ContinuityCategory =
  | 'Marvel Cinematic Universe'
  | 'X-Men Film Continuity'
  | 'Spider-Man Film Continuities'
  | 'Sony Spider-Man Universe'
  | 'Alternate Realities & Crossovers'
  | 'Other Marvel Film Continuities'
  | 'X-Men Animated Continuities';

export type ArtworkLicenseStatus =
  | 'authorized-licensed'
  | 'authorized-actor-portrait'
  | 'original-editorial-concept'
  | 'awaiting-licensed-key-art';

export type TrailerVerificationStatus = 'verified-official' | 'unavailable';

export type SourceVerificationCategory =
  | 'official-studio'
  | 'verified-third-party'
  | 'fan-curated-chronology'
  | 'concept-artwork'
  | 'unverified';

export interface MovieSourceReference {
  id: string;
  category: SourceVerificationCategory;
  categoryLabel: string;
  title: string;
  detail: string;
  url?: string;
  urlLabel?: string;
}

export type MovieEnvironmentRealm =
  | 'cosmic-space'
  | 'earth-metropolis'
  | 'mystic-sanctum'
  | 'wakanda-vibranium'
  | 'alternate-realities'
  | 'xmen-sanctuary'
  | 'fantastic-four-frontier'
  | 'spider-man-metropolis';

export type EnvironmentPresetId =
  | 'cosmic-blue'
  | 'golden-celestial'
  | 'violet-multiverse'
  | 'dramatic-crimson'
  | 'celestial-cosmos'
  | 'dark-dimension'
  | 'wakanda-vibranium'
  | 'earth-metropolis'
  | 'mystic-sanctum'
  | 'fantastic-four-frontier';

export type EnvironmentArchetype =
  | 'cosmic-gateway'
  | 'celestial-realm'
  | 'multiverse-nexus'
  | 'dark-dimension'
  | 'astral-frontier'
  | 'wakanda-citadel'
  | 'earth-skyline'
  | 'mystic-mandala';

export type InfinityStoneId =
  | 'space'
  | 'mind'
  | 'reality'
  | 'power'
  | 'time'
  | 'soul';

export type InfinityChapterId =
  | 'birth'
  | 'explorer'
  | 'quest'
  | 'gauntlet';

export type RouteName =
  | 'home'
  | 'infinity-stones'
  | 'universes'
  | 'universe-detail'
  | 'characters'
  | 'character-detail'
  | 'movies'
  | 'series'
  | 'comics'
  | 'movie-detail'
  | 'timelines'
  | 'watchlist'
  | 'relationship-graph'
  | 'post-credit-scenes'
  | 'doomsday-prep'
  | 'doctor-doom'
  | 'search'
  | 'about';

export type TimelineMode =
  | 'guide'
  | 'doomsday'
  | 'release'
  | 'chronology'
  | 'multiverse'
  | 'character'
  | 'saga';

export type VisualQuality = 'high' | 'balanced' | 'performance';

export type MovieType = 'live-action' | 'animated';

export type DecadeBucket = '1980s' | '1990s' | '2000s' | '2010s' | '2020s';

export interface RouteState {
  name: RouteName;
  id?: string;
  query?: string;
  timelineMode?: TimelineMode;
  timelineCharacterId?: string;
  stoneId?: InfinityStoneId;
  infinityChapter?: InfinityChapterId;
}

export interface UniverseVisualTheme {
  environment: EnvironmentPresetId;
  archetype: EnvironmentArchetype;
  primaryHex: string;
  secondaryHex: string;
  fogHex: string;
  ambientIntensity: number;
  particleIntensity: number;
  portalStyle: string;
  portalPosition: [number, number, number];
}

export interface Universe {
  id: string;
  designation: string;
  name: string;
  continuityCategory: ContinuityCategory;
  shortTagline: string;
  description: string;
  eraSpan: string;
  canonNote: string;
  featuredCharacterId: string;
  characterIds: string[];
  movieIds: string[];
  relatedUniverseIds: string[];
  visualTheme: UniverseVisualTheme;
  audioProfile: EnvironmentPresetId;
}

export interface CharacterMilestone {
  year: string;
  movieId: string;
  title: string;
  eventSummary: string;
  turningPoint: string;
}

export interface CharacterVariant {
  name: string;
  universeId: string;
  universeLabel: string;
  note: string;
}

export interface Character {
  id: string;
  name: string;
  alias: string;
  universeId: string;
  continuityCategory: ContinuityCategory;
  firstAppearanceMovieId: string;
  /** Series ID when the character first appears in a television series. */
  firstAppearanceSeriesId?: string | null;
  firstAppearanceLabel: string;
  role: string;
  summary: string;
  portraitUrl: string;
  portraitPath?: string | null;
  portrayedBy?: string | null;
  heroBackdropUrl: string;
  artworkType: 'original-placeholder' | 'licensed' | 'authorized-actor-portrait';
  artworkSource: string;
  artworkSourcePersonId?: string | null;
  artworkLicenseStatus: ArtworkLicenseStatus;
  artworkCreditNote: string;
  imageAlt: string;
  accentHex: string;
  secondaryHex: string;
  environmentPreset: EnvironmentPresetId;
  connectedMovieIds: string[];
  storyArcs: string[];
  alternateVersions: CharacterVariant[];
  milestones: CharacterMilestone[];
}

export interface MovieVisualExperience {
  environment: EnvironmentPresetId;
  realm: MovieEnvironmentRealm;
  archetype: EnvironmentArchetype;
  lighting: 'dramatic' | 'celestial' | 'mystic' | 'kinetic' | 'nocturnal';
  particleIntensity: number;
  primaryHex: string;
  accentHex: string;
}

export interface MovieAudioConfig {
  trackId: EnvironmentPresetId;
  trackLabel: string;
  transitionDuration: number;
}

export interface Movie {
  id: string;
  title: string;
  releaseDate: string;
  releaseYear: number;
  decade: DecadeBucket;
  movieType: MovieType;
  isMilestone?: boolean;
  milestoneLabel?: string;
  universeId: string;
  continuityCategory: ContinuityCategory;
  sagaId: string;
  phaseLabel: string;
  runtimeMinutes: number | null;
  director: string;
  mainCharacterIds: string[];
  connectedMovieIds: string[];
  storySummary: string;
  chronologyOrder: number;
  chronologyEra: string;
  chronologyConfidence: 'confirmed' | 'approximate' | 'disputed';
  chronologyNote: string;
  officialTrailerUrl: string | null;
  trailerVerificationStatus: TrailerVerificationStatus;
  trailerChannelName?: string;
  posterUrl: string | null;
  posterPath: string | null;
  backdropPath?: string | null;
  backdropUrl: string;
  thumbnailUrl: string;
  featuredPortraitUrl: string;
  artworkSource: string;
  artworkSourceMovieId?: string | null;
  artworkLicenseStatus: ArtworkLicenseStatus;
  imageAlt: string;
  visualExperience: MovieVisualExperience;
  audio: MovieAudioConfig;
}

export interface MovieArtworkManifestEntry {
  movieId: string;
  posterPath: string | null;
  backdropPath: string | null;
  source: string | null;
  sourceMovieId: string | null;
  licenseStatus: ArtworkLicenseStatus;
  missingReason?: string | null;
}

export interface CharacterArtworkManifestEntry {
  characterId: string;
  portraitPath: string | null;
  portrayedBy: string | null;
  creditedRole?: string | null;
  source: string | null;
  sourcePersonId: string | null;
  sourceMovieId?: string | null;
  referenceMovieId?: string | null;
  licenseStatus: ArtworkLicenseStatus;
  missingReason?: string | null;
}

export interface SeriesItem {
  id: string;
  title: string;
  releaseYear: number;
  seasons: string;
  universeId: string;
  continuityCategory: ContinuityCategory;
  phaseLabel: string;
  chronologyOrder: number;
  chronologyEra: string;
  chronologyConfidence: 'confirmed' | 'approximate' | 'disputed';
  chronologyNote: string;
  storySummary: string;
  mainCharacterIds: string[];
  connectedMovieIds: string[];
  accentHex: string;
}

export interface Saga {
  id: string;
  name: string;
  continuityCategory: ContinuityCategory;
  span: string;
  description: string;
  keyThemes: string[];
  accentHex: string;
  phases: {
    name: string;
    movieIds: string[];
    focus: string;
  }[];
  keyCharacterIds: string[];
}

export interface TimelineEventItem {
  id: string;
  era: string;
  title: string;
  description: string;
  movieId: string;
  universeId: string;
  confidence: 'confirmed' | 'approximate' | 'disputed';
}

export interface ConnectionLink {
  id: string;
  sourceType: 'character' | 'universe' | 'movie';
  sourceId: string;
  targetType: 'character' | 'universe' | 'movie';
  targetId: string;
  relationship: string;
  description: string;
}

export interface RecentlyViewedItem {
  type: 'universe' | 'character' | 'movie';
  id: string;
  title: string;
  subtitle: string;
  timestamp: number;
}

export type UniverseSoundscapeId =
  | 'mcu'
  | 'xmen'
  | 'spiderman'
  | 'fantastic-four'
  | 'sony-ssu'
  | 'cosmic-multiverse';

export type SoundscapeSelection = 'auto' | UniverseSoundscapeId;

export interface UserProgressState {
  watchlist: string[];
  watched: string[];
  favoriteCharacters: string[];
  preferredUniverseId: string | null;
  recentlyViewed: RecentlyViewedItem[];
  /** Runtime session audio unlocked state (always resets to false on fresh page load for browser autoplay policy) */
  audioEnabled: boolean;
  /** Persistent user mute preference — if true, audio will never auto-unmute on reload or interaction */
  audioMuted: boolean;
  /** Toggle continuous universe background music independently of movie previews */
  backgroundMusicEnabled: boolean;
  /** Toggle movie hover / tap audio previews independently of background music */
  moviePreviewsEnabled: boolean;
  /** Legacy alias kept in sync with backgroundVolume for backwards compatibility */
  audioVolume: number;
  /** Background orchestral soundscape channel volume (0..1) */
  backgroundVolume: number;
  /** Movie motif preview channel volume (0..1) */
  previewVolume: number;
  /** Selected ambient soundscape mode ('auto' follows active universe/realm or locks to one of 6 universes) */
  selectedSoundscape: SoundscapeSelection;
  visualQuality: VisualQuality;
  reducedMotion: boolean;
}
