import audioAssetManifest from './audioAssetManifest.json';
import type {
  EnvironmentPresetId,
  Movie,
  UniverseSoundscapeId,
} from '../types/multiverse';

export type AudioLicenseStatus =
  | 'original-marvelverse-composition'
  | 'licensed-official-preview';

export interface UniverseSoundscapeTrack {
  id: UniverseSoundscapeId;
  title: string;
  universeLabel: string;
  subtitle: string;
  assetUrl: string;
  durationSeconds: number;
  musicalKey: string;
  instrumentation: string;
  accentHex: string;
  licenseStatus: AudioLicenseStatus;
  /** Optional licensed studio ambient track URL override if licensing rights are acquired */
  licensedTrackUrl?: string | null;
}

export interface MovieMotifProfile {
  motifId: string;
  motifTitle: string;
  assetUrl: string;
  durationSeconds: number;
  genreProfile: string;
  moodTags: string[];
  instrumentation: string;
}

export interface MovieAudioMetadata {
  movieId: string;
  motifId: string;
  motifTitle: string;
  previewAssetUrl: string;
  /** Optional licensed official soundtrack preview URL (used automatically when populated & licensed) */
  licensedPreviewUrl?: string | null;
  licenseStatus: AudioLicenseStatus;
  genreProfile: string;
  moodTags: string[];
  instrumentation: string;
  /** Subtle per-film harmonic pitch variation (0.97–1.03) so sibling films retain distinct character */
  playbackRate: number;
  /** Suggested universe ambient soundscape when viewing this film */
  soundscapeId: UniverseSoundscapeId;
}

function getSoundscapeUrl(id: keyof typeof audioAssetManifest.soundscapes, fallback: string): string {
  return audioAssetManifest.soundscapes[id]?.url ?? fallback;
}

function getPreviewUrl(id: keyof typeof audioAssetManifest.previews, fallback: string): string {
  return audioAssetManifest.previews[id]?.url ?? fallback;
}

/**
 * Six original, seamlessly looping 32-second studio-mastered orchestral/cosmic soundscapes
 * stored in `/public/audio/soundscapes/` with content-hashed URLs from audioAssetManifest.json.
 */
export const UNIVERSE_SOUNDSCAPES: Record<
  UniverseSoundscapeId,
  UniverseSoundscapeTrack
> = {
  mcu: {
    id: 'mcu',
    title: 'Heroic Horizon',
    universeLabel: 'MCU (Earth-199999)',
    subtitle: 'Driving spiccato cello ostinato, noble French horn melody & choir bloom',
    assetUrl: getSoundscapeUrl('mcu', '/audio/soundscapes/mcu-heroic-horizon.mp3'),
    durationSeconds: 32,
    musicalKey: 'D Minor',
    instrumentation: 'Spiccato strings, soaring violins, noble French horns, vocal choir, timpani',
    accentHex: '#38BDF8',
    licenseStatus: 'original-marvelverse-composition',
    licensedTrackUrl: null,
  },
  xmen: {
    id: 'xmen',
    title: 'Amber Sanctuary',
    universeLabel: 'X-Men Continuity',
    subtitle: 'Expressive solo cello melody, felt cinema piano & amber horn swells',
    assetUrl: getSoundscapeUrl('xmen', '/audio/soundscapes/xmen-amber-sanctuary.mp3'),
    durationSeconds: 32,
    musicalKey: 'C Minor',
    instrumentation: 'Solo cello lead, felt cinema piano, amber strings, warm horns, choir sigh',
    accentHex: '#F59E0B',
    licenseStatus: 'original-marvelverse-composition',
    licensedTrackUrl: null,
  },
  spiderman: {
    id: 'spiderman',
    title: 'Metropolis Web',
    universeLabel: 'Spider-Man Continuities',
    subtitle: 'Sparkling skyline piano arpeggios, soaring violin lead & hopeful brass',
    assetUrl: getSoundscapeUrl('spiderman', '/audio/soundscapes/spiderman-metropolis-web.mp3'),
    durationSeconds: 32,
    musicalKey: 'F Major / D Minor',
    instrumentation: 'Acoustic piano arpeggios, soaring solo violin, pizzicato pulse, French horns',
    accentHex: '#EF4444',
    licenseStatus: 'original-marvelverse-composition',
    licensedTrackUrl: null,
  },
  'fantastic-four': {
    id: 'fantastic-four',
    title: 'Cosmic Frontier',
    universeLabel: 'Fantastic Four Frontier',
    subtitle: '1960s retro-futuristic CS-80 pads, Lydian celesta harp & exploratory brass',
    assetUrl: getSoundscapeUrl('fantastic-four', '/audio/soundscapes/fantastic-four-cosmic-frontier.mp3'),
    durationSeconds: 32,
    musicalKey: 'Eb Lydian',
    instrumentation: 'Analog CS-80 pads, celesta & harp constellations, starlight choir, Lydian brass',
    accentHex: '#60A5FA',
    licenseStatus: 'original-marvelverse-composition',
    licensedTrackUrl: null,
  },
  'sony-ssu': {
    id: 'sony-ssu',
    title: 'Obsidian Pulse',
    universeLabel: 'Sony Spider-Man / Venom',
    subtitle: 'Growling Reese sub-bass, dark low brass BRAAAMs & nocturnal shadow cello',
    assetUrl: getSoundscapeUrl('sony-ssu', '/audio/soundscapes/sony-ssu-obsidian-pulse.mp3'),
    durationSeconds: 32,
    musicalKey: 'G Phrygian / Minor',
    instrumentation: 'Modulated Reese sub-bass, cinematic BRAAAM brass, industrial anvils, shadow cello',
    accentHex: '#A855F7',
    licenseStatus: 'original-marvelverse-composition',
    licensedTrackUrl: null,
  },
  'cosmic-multiverse': {
    id: 'cosmic-multiverse',
    title: 'Multiverse Nexus',
    universeLabel: 'Cosmic Multiverse',
    subtitle: 'Vast vocal nebula choir, crystalline astral harp & evolving space synths',
    assetUrl: getSoundscapeUrl('cosmic-multiverse', '/audio/soundscapes/cosmic-multiverse-nexus.mp3'),
    durationSeconds: 32,
    musicalKey: 'A Dorian',
    instrumentation: 'Vocal formant nebula choir, cosmic synth pads, astral harp, bronze gong',
    accentHex: '#C084FC',
    licenseStatus: 'original-marvelverse-composition',
    licensedTrackUrl: null,
  },
};

export const UNIVERSE_SOUNDSCAPE_LIST: UniverseSoundscapeTrack[] = [
  UNIVERSE_SOUNDSCAPES.mcu,
  UNIVERSE_SOUNDSCAPES.xmen,
  UNIVERSE_SOUNDSCAPES.spiderman,
  UNIVERSE_SOUNDSCAPES['fantastic-four'],
  UNIVERSE_SOUNDSCAPES['sony-ssu'],
  UNIVERSE_SOUNDSCAPES['cosmic-multiverse'],
];

/**
 * Sixteen distinct 12-second studio-mastered movie motif previews
 * stored in `/public/audio/previews/` with content-hashed URLs.
 * Every composition is 100% original to MARVELVERSE (zero copyrighted film scores).
 */
export const MOVIE_MOTIF_PROFILES: Record<string, MovieMotifProfile> = {
  'iron-man-arc-forge': {
    motifId: 'iron-man-arc-forge',
    motifTitle: 'Arc Forge Overture',
    assetUrl: getPreviewUrl('iron-man-arc-forge', '/audio/previews/iron-man-arc-forge.mp3'),
    durationSeconds: 12,
    genreProfile: 'Industrial-Heroic Metallic Rock Orchestra',
    moodTags: ['Heroic', 'Metallic', 'High-Tech'],
    instrumentation: 'Overdriven metallic synth-guitar riffs, forging anvils, turbine bass, soaring brass',
  },
  'avengers-endgame-legacy': {
    motifId: 'avengers-endgame-legacy',
    motifTitle: 'Assembled Legacy Elegy',
    assetUrl: getPreviewUrl('avengers-endgame-legacy', '/audio/previews/avengers-endgame-legacy.mp3'),
    durationSeconds: 12,
    genreProfile: 'Monumental Emotional Heroic Orchestra',
    moodTags: ['Emotional', 'Heroic', 'Monumental'],
    instrumentation: '16th-note spiccato strings, heroic horn anthem, vocal choir climax, thunderous timpani',
  },
  'doctor-strange-sanctum-prism': {
    motifId: 'doctor-strange-sanctum-prism',
    motifTitle: 'Sanctum Dimensional Prism',
    assetUrl: getPreviewUrl('doctor-strange-sanctum-prism', '/audio/previews/doctor-strange-sanctum-prism.mp3'),
    durationSeconds: 12,
    genreProfile: 'Mystical Arcane Dimensional Suite',
    moodTags: ['Mystical', 'Arcane', 'Dimensional'],
    instrumentation: 'Karplus-Strong harpsichord mandala, Phrygian violin solo, arcane choir, dimensional gong',
  },
  'guardians-cosmic-odyssey': {
    motifId: 'guardians-cosmic-odyssey',
    motifTitle: 'Starlight Cosmic Odyssey',
    assetUrl: getPreviewUrl('guardians-cosmic-odyssey', '/audio/previews/guardians-cosmic-odyssey.mp3'),
    durationSeconds: 12,
    genreProfile: '1980s Retro-Cosmic Synthwave Adventure',
    moodTags: ['Cosmic', 'Adventurous', 'Retro'],
    instrumentation: 'Octave synthwave bassline, warm Juno brass-synth chords, starlight lead, driving groove',
  },
  'black-panther-vibranium-drums': {
    motifId: 'black-panther-vibranium-drums',
    motifTitle: 'Vibranium Citadel Drums',
    assetUrl: getPreviewUrl('black-panther-vibranium-drums', '/audio/previews/black-panther-vibranium-drums.mp3'),
    durationSeconds: 12,
    genreProfile: 'Regal Polyrhythmic Percussion & Choir',
    moodTags: ['Regal', 'Percussive', 'Powerful'],
    instrumentation: 'Pitch-bending talking drums, ancestral vocal formant choir, regal Wakandan brass',
  },
  'spiderman-no-way-home-heart': {
    motifId: 'spiderman-no-way-home-heart',
    motifTitle: 'Skyline Heart & Responsibility',
    assetUrl: getPreviewUrl('spiderman-no-way-home-heart', '/audio/previews/spiderman-no-way-home-heart.mp3'),
    durationSeconds: 12,
    genreProfile: 'Heartfelt Emotional Superhero Orchestra',
    moodTags: ['Emotional', 'Soaring', 'Heartfelt'],
    instrumentation: 'Intimate acoustic piano opening, heart-tugging violin solo, hopeful orchestral brass',
  },
  'spiderverse-kinetic-dimension': {
    motifId: 'spiderverse-kinetic-dimension',
    motifTitle: 'Kinetic Dimension Leap',
    assetUrl: getPreviewUrl('spiderverse-kinetic-dimension', '/audio/previews/spiderverse-kinetic-dimension.mp3'),
    durationSeconds: 12,
    genreProfile: 'Modern Urban 808 Multiverse Groove',
    moodTags: ['Kinetic', 'Vibrant', 'Modern'],
    instrumentation: 'Gliding 808 sub-bass slides, trap hi-hat rolls, prismatic neo-soul synth stabs',
  },
  'captain-america-shield-honor': {
    motifId: 'captain-america-shield-honor',
    motifTitle: 'Vanguard Shield Fanfare',
    assetUrl: getPreviewUrl('captain-america-shield-honor', '/audio/previews/captain-america-shield-honor.mp3'),
    durationSeconds: 12,
    genreProfile: 'Noble Military Brass March',
    moodTags: ['Noble', 'Tactical', 'Resolute'],
    instrumentation: 'Military snare cadence & rolls, noble trumpet/horn anthem, resolute marching strings',
  },
  'thor-asgard-thunder': {
    motifId: 'thor-asgard-thunder',
    motifTitle: 'Bifrost Thunder Hymn',
    assetUrl: getPreviewUrl('thor-asgard-thunder', '/audio/previews/thor-asgard-thunder.mp3'),
    durationSeconds: 12,
    genreProfile: 'Mythic Norse Storm Orchestra',
    moodTags: ['Mythic', 'Thunderous', 'Celestial'],
    instrumentation: 'Rolling thunder crack, Nordic war-horn fifths, galloping triplets, Bifrost choir',
  },
  'hulk-gamma-colossus': {
    motifId: 'hulk-gamma-colossus',
    motifTitle: 'Gamma Colossus Pulse',
    assetUrl: getPreviewUrl('hulk-gamma-colossus', '/audio/previews/hulk-gamma-colossus.mp3'),
    durationSeconds: 12,
    genreProfile: 'Visceral Heavy Monster Tension',
    moodTags: ['Intense', 'Heavy', 'Visceral'],
    instrumentation: 'Cavernous sub-brass BRAAAMs, accelerating heartbeat drums, chromatic string stabs',
  },
  'antman-quantum-clockwork': {
    motifId: 'antman-quantum-clockwork',
    motifTitle: 'Quantum Clockwork Heist',
    assetUrl: getPreviewUrl('antman-quantum-clockwork', '/audio/previews/antman-quantum-clockwork.mp3'),
    durationSeconds: 12,
    genreProfile: 'Clever Swung Heist & Quantum Groove',
    moodTags: ['Clever', 'Rhythmic', 'Quantum'],
    instrumentation: 'Sneaking pizzicato upright bass, swung rimshot groove, playful celesta & brass hits',
  },
  'shang-chi-ten-rings-resonance': {
    motifId: 'shang-chi-ten-rings-resonance',
    motifTitle: 'Ten Rings Resonance',
    assetUrl: getPreviewUrl('shang-chi-ten-rings-resonance', '/audio/previews/shang-chi-ten-rings-resonance.mp3'),
    durationSeconds: 12,
    genreProfile: 'Pentatonic Martial Orchestral Suite',
    moodTags: ['Graceful', 'Mystic', 'Heroic'],
    instrumentation: 'Plucked guzheng cascades, resonant bronze gong, martial taiko, gliding erhu-style solo',
  },
  'xmen-mutant-elegy': {
    motifId: 'xmen-mutant-elegy',
    motifTitle: 'Mutant Sanctuary Elegy',
    assetUrl: getPreviewUrl('xmen-mutant-elegy', '/audio/previews/xmen-mutant-elegy.mp3'),
    durationSeconds: 12,
    genreProfile: 'Poignant Dramatic Mutant Orchestra',
    moodTags: ['Dramatic', 'Poignant', 'Resilient'],
    instrumentation: 'Haunting felt piano ostinato, passionate solo cello & violin duet, solemn brass',
  },
  'deadpool-chaos-overture': {
    motifId: 'deadpool-chaos-overture',
    motifTitle: 'Crimson Chaos Overture',
    assetUrl: getPreviewUrl('deadpool-chaos-overture', '/audio/previews/deadpool-chaos-overture.mp3'),
    durationSeconds: 12,
    genreProfile: 'Swaggering Irreverent Punk-Brass Rock',
    moodTags: ['Energetic', 'Bold', 'Kinetic'],
    instrumentation: 'Swaggering punk-synth bass, overdriven guitar stabs, punchy big-band brass, rock drums',
  },
  'fantastic-four-first-steps-wonder': {
    motifId: 'fantastic-four-first-steps-wonder',
    motifTitle: 'First Steps Celestial Wonder',
    assetUrl: getPreviewUrl('fantastic-four-first-steps-wonder', '/audio/previews/fantastic-four-first-steps-wonder.mp3'),
    durationSeconds: 12,
    genreProfile: 'Optimistic 1960s Space-Age Wonder',
    moodTags: ['Wonder', 'Optimistic', 'Exploratory'],
    instrumentation: 'Bright Lydian brass fanfare, retro CS-80 synth, sparkling celesta, uplifting choir',
  },
  'venom-nocturnal-symbiote': {
    motifId: 'venom-nocturnal-symbiote',
    motifTitle: 'Nocturnal Symbiote Tension',
    assetUrl: getPreviewUrl('venom-nocturnal-symbiote', '/audio/previews/venom-nocturnal-symbiote.mp3'),
    durationSeconds: 12,
    genreProfile: 'Dark Predatory Symbiote Thriller',
    moodTags: ['Dark', 'Nocturnal', 'Brooding'],
    instrumentation: 'Growling Reese sub-bass, monstrous BRAAAM blasts, metallic scrapes, sinister tremolo',
  },
};

interface MovieAudioAssignment {
  motifId: keyof typeof MOVIE_MOTIF_PROFILES;
  soundscapeId: UniverseSoundscapeId;
  playbackRate?: number;
  licensedPreviewUrl?: string | null;
}

/**
 * Explicit movie-to-motif mapping for all 75 theatrical films in MARVELVERSE.
 * To connect a legally licensed official soundtrack preview for any movie in the future,
 * populate `licensedPreviewUrl` and update `licenseStatus` in `buildMovieAudioMetadata`.
 */
const EXPLICIT_MOVIE_ASSIGNMENTS: Record<string, MovieAudioAssignment> = {
  // MCU — Iron Man & Avengers Core
  'iron-man-2008': { motifId: 'iron-man-arc-forge', soundscapeId: 'mcu', playbackRate: 1.0 },
  'iron-man-2-2010': { motifId: 'iron-man-arc-forge', soundscapeId: 'mcu', playbackRate: 1.02 },
  'iron-man-3-2013': { motifId: 'iron-man-arc-forge', soundscapeId: 'mcu', playbackRate: 0.98 },
  'the-incredible-hulk-2008': { motifId: 'hulk-gamma-colossus', soundscapeId: 'mcu', playbackRate: 1.0 },
  'thor-2011': { motifId: 'thor-asgard-thunder', soundscapeId: 'cosmic-multiverse', playbackRate: 1.0 },
  'thor-the-dark-world-2013': { motifId: 'thor-asgard-thunder', soundscapeId: 'cosmic-multiverse', playbackRate: 0.97 },
  'thor-ragnarok-2017': { motifId: 'thor-asgard-thunder', soundscapeId: 'cosmic-multiverse', playbackRate: 1.03 },
  'thor-love-and-thunder-2022': { motifId: 'thor-asgard-thunder', soundscapeId: 'cosmic-multiverse', playbackRate: 1.015 },
  'captain-america-the-first-avenger-2011': { motifId: 'captain-america-shield-honor', soundscapeId: 'mcu', playbackRate: 1.0 },
  'captain-america-the-winter-soldier-2014': { motifId: 'captain-america-shield-honor', soundscapeId: 'mcu', playbackRate: 0.975 },
  'captain-america-civil-war-2016': { motifId: 'captain-america-shield-honor', soundscapeId: 'mcu', playbackRate: 0.99 },
  'captain-america-brave-new-world-2025': { motifId: 'captain-america-shield-honor', soundscapeId: 'mcu', playbackRate: 1.02 },
  'the-avengers-2012': { motifId: 'avengers-endgame-legacy', soundscapeId: 'mcu', playbackRate: 1.02 },
  'avengers-age-of-ultron-2015': { motifId: 'avengers-endgame-legacy', soundscapeId: 'mcu', playbackRate: 0.985 },
  'avengers-infinity-war-2018': { motifId: 'avengers-endgame-legacy', soundscapeId: 'cosmic-multiverse', playbackRate: 0.97 },
  'avengers-endgame-2019': { motifId: 'avengers-endgame-legacy', soundscapeId: 'mcu', playbackRate: 1.0 },
  'guardians-of-the-galaxy-2014': { motifId: 'guardians-cosmic-odyssey', soundscapeId: 'cosmic-multiverse', playbackRate: 1.0 },
  'guardians-of-the-galaxy-vol-2-2017': { motifId: 'guardians-cosmic-odyssey', soundscapeId: 'cosmic-multiverse', playbackRate: 1.02 },
  'guardians-of-the-galaxy-vol-3-2023': { motifId: 'guardians-cosmic-odyssey', soundscapeId: 'cosmic-multiverse', playbackRate: 0.98 },
  'ant-man-2015': { motifId: 'antman-quantum-clockwork', soundscapeId: 'mcu', playbackRate: 1.0 },
  'ant-man-and-the-wasp-2018': { motifId: 'antman-quantum-clockwork', soundscapeId: 'mcu', playbackRate: 1.02 },
  'ant-man-quantumania-2023': { motifId: 'antman-quantum-clockwork', soundscapeId: 'cosmic-multiverse', playbackRate: 0.97 },
  'doctor-strange-2016': { motifId: 'doctor-strange-sanctum-prism', soundscapeId: 'cosmic-multiverse', playbackRate: 1.0 },
  'doctor-strange-multiverse-of-madness-2022': { motifId: 'doctor-strange-sanctum-prism', soundscapeId: 'cosmic-multiverse', playbackRate: 0.975 },
  'spider-man-homecoming-2017': { motifId: 'spiderman-no-way-home-heart', soundscapeId: 'spiderman', playbackRate: 1.025 },
  'spider-man-far-from-home-2019': { motifId: 'spiderman-no-way-home-heart', soundscapeId: 'spiderman', playbackRate: 1.01 },
  'spider-man-no-way-home-2021': { motifId: 'spiderman-no-way-home-heart', soundscapeId: 'spiderman', playbackRate: 1.0 },
  'spider-man-brand-new-day-2026': { motifId: 'spiderman-no-way-home-heart', soundscapeId: 'spiderman', playbackRate: 1.03 },
  'black-panther-2018': { motifId: 'black-panther-vibranium-drums', soundscapeId: 'mcu', playbackRate: 1.0 },
  'black-panther-wakanda-forever-2022': { motifId: 'black-panther-vibranium-drums', soundscapeId: 'mcu', playbackRate: 0.975 },
  'captain-marvel-2019': { motifId: 'guardians-cosmic-odyssey', soundscapeId: 'cosmic-multiverse', playbackRate: 1.03 },
  'the-marvels-2023': { motifId: 'guardians-cosmic-odyssey', soundscapeId: 'cosmic-multiverse', playbackRate: 1.015 },
  'black-widow-2021': { motifId: 'captain-america-shield-honor', soundscapeId: 'mcu', playbackRate: 0.965 },
  'shang-chi-2021': { motifId: 'shang-chi-ten-rings-resonance', soundscapeId: 'mcu', playbackRate: 1.0 },
  'eternals-2021': { motifId: 'fantastic-four-first-steps-wonder', soundscapeId: 'cosmic-multiverse', playbackRate: 0.97 },
  'thunderbolts-2025': { motifId: 'hulk-gamma-colossus', soundscapeId: 'mcu', playbackRate: 1.015 },
  'deadpool-and-wolverine-2024': { motifId: 'deadpool-chaos-overture', soundscapeId: 'xmen', playbackRate: 1.0 },
  'fantastic-four-first-steps-2025': { motifId: 'fantastic-four-first-steps-wonder', soundscapeId: 'fantastic-four', playbackRate: 1.0 },

  // X-Men Film Continuity
  'x-men-2000': { motifId: 'xmen-mutant-elegy', soundscapeId: 'xmen', playbackRate: 1.0 },
  'x2-2003': { motifId: 'xmen-mutant-elegy', soundscapeId: 'xmen', playbackRate: 0.985 },
  'x-men-the-last-stand-2006': { motifId: 'xmen-mutant-elegy', soundscapeId: 'xmen', playbackRate: 0.97 },
  'x-men-origins-wolverine-2009': { motifId: 'xmen-mutant-elegy', soundscapeId: 'xmen', playbackRate: 0.99 },
  'x-men-first-class-2011': { motifId: 'xmen-mutant-elegy', soundscapeId: 'xmen', playbackRate: 1.02 },
  'the-wolverine-2013': { motifId: 'xmen-mutant-elegy', soundscapeId: 'xmen', playbackRate: 0.97 },
  'x-men-days-of-future-past-2014': { motifId: 'xmen-mutant-elegy', soundscapeId: 'xmen', playbackRate: 1.01 },
  'deadpool-2016': { motifId: 'deadpool-chaos-overture', soundscapeId: 'xmen', playbackRate: 1.02 },
  'x-men-apocalypse-2016': { motifId: 'xmen-mutant-elegy', soundscapeId: 'xmen', playbackRate: 0.965 },
  'logan-2017': { motifId: 'xmen-mutant-elegy', soundscapeId: 'xmen', playbackRate: 0.955 },
  'deadpool-2-2018': { motifId: 'deadpool-chaos-overture', soundscapeId: 'xmen', playbackRate: 0.985 },
  'dark-phoenix-2019': { motifId: 'xmen-mutant-elegy', soundscapeId: 'xmen', playbackRate: 0.97 },
  'the-new-mutants-2020': { motifId: 'xmen-mutant-elegy', soundscapeId: 'xmen', playbackRate: 1.02 },

  // Raimi, Webb & Spider-Verse Continuities
  'spider-man-2002': { motifId: 'spiderman-no-way-home-heart', soundscapeId: 'spiderman', playbackRate: 0.98 },
  'spider-man-2-2004': { motifId: 'spiderman-no-way-home-heart', soundscapeId: 'spiderman', playbackRate: 0.99 },
  'spider-man-3-2007': { motifId: 'venom-nocturnal-symbiote', soundscapeId: 'spiderman', playbackRate: 1.015 },
  'the-amazing-spider-man-2012': { motifId: 'spiderman-no-way-home-heart', soundscapeId: 'spiderman', playbackRate: 1.015 },
  'the-amazing-spider-man-2-2014': { motifId: 'spiderman-no-way-home-heart', soundscapeId: 'spiderman', playbackRate: 0.975 },
  'spider-man-into-the-spider-verse-2018': { motifId: 'spiderverse-kinetic-dimension', soundscapeId: 'spiderman', playbackRate: 1.0 },
  'spider-man-across-the-spider-verse-2023': { motifId: 'spiderverse-kinetic-dimension', soundscapeId: 'cosmic-multiverse', playbackRate: 1.025 },

  // Sony Spider-Man Universe (SSU)
  'venom-2018': { motifId: 'venom-nocturnal-symbiote', soundscapeId: 'sony-ssu', playbackRate: 1.0 },
  'venom-let-there-be-carnage-2021': { motifId: 'venom-nocturnal-symbiote', soundscapeId: 'sony-ssu', playbackRate: 1.025 },
  'morbius-2022': { motifId: 'venom-nocturnal-symbiote', soundscapeId: 'sony-ssu', playbackRate: 0.975 },
  'madame-web-2024': { motifId: 'spiderman-no-way-home-heart', soundscapeId: 'sony-ssu', playbackRate: 0.985 },
  'venom-the-last-dance-2024': { motifId: 'venom-nocturnal-symbiote', soundscapeId: 'sony-ssu', playbackRate: 0.99 },
  'kraven-the-hunter-2024': { motifId: 'venom-nocturnal-symbiote', soundscapeId: 'sony-ssu', playbackRate: 0.96 },

  // Fantastic Four Legacy
  'fantastic-four-2005': { motifId: 'fantastic-four-first-steps-wonder', soundscapeId: 'fantastic-four', playbackRate: 1.02 },
  'fantastic-four-rise-of-the-silver-surfer-2007': { motifId: 'fantastic-four-first-steps-wonder', soundscapeId: 'fantastic-four', playbackRate: 0.985 },
  'fantastic-four-2015': { motifId: 'fantastic-four-first-steps-wonder', soundscapeId: 'fantastic-four', playbackRate: 0.96 },

  // Other Legacy Marvel Continuities
  'blade-1998': { motifId: 'venom-nocturnal-symbiote', soundscapeId: 'sony-ssu', playbackRate: 1.03 },
  'blade-2-2002': { motifId: 'venom-nocturnal-symbiote', soundscapeId: 'sony-ssu', playbackRate: 1.01 },
  'blade-trinity-2004': { motifId: 'venom-nocturnal-symbiote', soundscapeId: 'sony-ssu', playbackRate: 0.985 },
  'daredevil-2003': { motifId: 'hulk-gamma-colossus', soundscapeId: 'sony-ssu', playbackRate: 1.02 },
  'hulk-2003': { motifId: 'hulk-gamma-colossus', soundscapeId: 'mcu', playbackRate: 0.97 },
  'the-punisher-2004': { motifId: 'hulk-gamma-colossus', soundscapeId: 'sony-ssu', playbackRate: 0.96 },
  'ghost-rider-2007': { motifId: 'doctor-strange-sanctum-prism', soundscapeId: 'sony-ssu', playbackRate: 0.965 },
  'big-hero-6-2014': { motifId: 'iron-man-arc-forge', soundscapeId: 'mcu', playbackRate: 1.03 },
};

/**
 * Resolves the appropriate universe ambient soundscape for a given 3D environment preset
 * and optional universe / movie context.
 */
export function resolveUniverseSoundscapeId(
  preset: EnvironmentPresetId,
  universeId?: string | null,
  movie?: Movie | null,
): UniverseSoundscapeId {
  if (movie) {
    const explicit = EXPLICIT_MOVIE_ASSIGNMENTS[movie.id];
    if (explicit) return explicit.soundscapeId;
  }

  if (universeId) {
    if (universeId === 'xmen-earth-10005') return 'xmen';
    if (universeId === 'spider-continuities') return 'spiderman';
    if (universeId === 'ssu-earth-688') return 'sony-ssu';
    if (universeId === 'mcu-earth-199999') {
      if (preset === 'mystic-sanctum' || preset === 'celestial-cosmos' || preset === 'violet-multiverse') {
        return 'cosmic-multiverse';
      }
      return 'mcu';
    }
    if (universeId === 'alternate-realities-nexus') {
      if (preset === 'fantastic-four-frontier') return 'fantastic-four';
      return 'cosmic-multiverse';
    }
  }

  switch (preset) {
    case 'golden-celestial':
      return 'xmen';
    case 'dramatic-crimson':
      return 'spiderman';
    case 'fantastic-four-frontier':
      return 'fantastic-four';
    case 'dark-dimension':
      return 'sony-ssu';
    case 'violet-multiverse':
    case 'celestial-cosmos':
    case 'mystic-sanctum':
      return 'cosmic-multiverse';
    case 'cosmic-blue':
    case 'earth-metropolis':
    case 'wakanda-vibranium':
    default:
      return 'mcu';
  }
}

/**
 * Returns full audio metadata for any MARVELVERSE film ID, including its original motif track
 * and optional future licensed preview override field.
 */
export function getMovieAudioMetadata(movieId: string): MovieAudioMetadata {
  const assignment = EXPLICIT_MOVIE_ASSIGNMENTS[movieId] ?? {
    motifId: 'avengers-endgame-legacy' as const,
    soundscapeId: 'mcu' as const,
    playbackRate: 1.0,
    licensedPreviewUrl: null,
  };
  const profile = MOVIE_MOTIF_PROFILES[assignment.motifId];
  const hasLicensed = Boolean(assignment.licensedPreviewUrl);

  return {
    movieId,
    motifId: profile.motifId,
    motifTitle: profile.motifTitle,
    previewAssetUrl: hasLicensed
      ? (assignment.licensedPreviewUrl as string)
      : profile.assetUrl,
    licensedPreviewUrl: assignment.licensedPreviewUrl ?? null,
    licenseStatus: hasLicensed
      ? 'licensed-official-preview'
      : 'original-marvelverse-composition',
    genreProfile: profile.genreProfile,
    moodTags: profile.moodTags,
    instrumentation: profile.instrumentation,
    playbackRate: assignment.playbackRate ?? 1.0,
    soundscapeId: assignment.soundscapeId,
  };
}

export const AUDIO_ASSETS_SUMMARY = {
  totalSoundscapes: UNIVERSE_SOUNDSCAPE_LIST.length,
  totalMovieMotifs: Object.keys(MOVIE_MOTIF_PROFILES).length,
  totalMappedMovies: Object.keys(EXPLICIT_MOVIE_ASSIGNMENTS).length,
  soundscapeFiles: UNIVERSE_SOUNDSCAPE_LIST.map((s) => ({
    id: s.id,
    title: s.title,
    universeLabel: s.universeLabel,
    assetUrl: s.assetUrl,
  })),
  motifFiles: Object.values(MOVIE_MOTIF_PROFILES).map((m) => ({
    motifId: m.motifId,
    motifTitle: m.motifTitle,
    genreProfile: m.genreProfile,
    assetUrl: m.assetUrl,
  })),
};
