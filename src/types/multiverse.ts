export type ContinuityCategory =
  | 'Marvel Cinematic Universe'
  | 'X-Men Film Continuity'
  | 'Spider-Man Film Continuities'
  | 'Sony Spider-Man Universe'
  | 'Alternate Realities & Crossovers'
  | 'Other Marvel Film Continuities';

export type EnvironmentPresetId =
  | 'cosmic-blue'
  | 'golden-celestial'
  | 'violet-multiverse'
  | 'dramatic-crimson'
  | 'celestial-cosmos'
  | 'dark-dimension';

export type EnvironmentArchetype =
  | 'cosmic-gateway'
  | 'celestial-realm'
  | 'multiverse-nexus'
  | 'dark-dimension'
  | 'astral-frontier';

export type RouteName =
  | 'home'
  | 'universes'
  | 'universe-detail'
  | 'characters'
  | 'character-detail'
  | 'movies'
  | 'movie-detail'
  | 'timelines'
  | 'watchlist'
  | 'search'
  | 'about';

export type TimelineMode =
  | 'release'
  | 'chronology'
  | 'character'
  | 'multiverse'
  | 'saga';

export type VisualQuality = 'high' | 'balanced' | 'performance';

export type MovieType = 'live-action' | 'animated';

export type DecadeBucket = '1990s' | '2000s' | '2010s' | '2020s';

export interface RouteState {
  name: RouteName;
  id?: string;
  query?: string;
  timelineMode?: TimelineMode;
  timelineCharacterId?: string;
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
  firstAppearanceLabel: string;
  role: string;
  summary: string;
  portraitUrl: string;
  artworkType: 'original-placeholder' | 'licensed';
  artworkCreditNote: string;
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
  officialTrailerUrl: string;
  featuredPortraitUrl: string;
  backdropUrl: string;
  visualExperience: MovieVisualExperience;
  audio: MovieAudioConfig;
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

export interface UserProgressState {
  watchlist: string[];
  watched: string[];
  favoriteCharacters: string[];
  preferredUniverseId: string | null;
  recentlyViewed: RecentlyViewedItem[];
  audioEnabled: boolean;
  audioVolume: number;
  visualQuality: VisualQuality;
  reducedMotion: boolean;
}
