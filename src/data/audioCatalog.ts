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

/**
 * Six original, seamlessly looping 24-second studio-mastered orchestral/cosmic soundscapes
 * stored in `/public/audio/soundscapes/`.
 */
export const UNIVERSE_SOUNDSCAPES: Record<
  UniverseSoundscapeId,
  UniverseSoundscapeTrack
> = {
  mcu: {
    id: 'mcu',
    title: 'Heroic Horizon',
    universeLabel: 'MCU (Earth-199999)',
    subtitle: 'Heroic orchestral strings, warm French horn swells & deep sub-drone',
    assetUrl: '/audio/soundscapes/mcu-heroic-horizon.mp3',
    durationSeconds: 24,
    musicalKey: 'D Minor',
    instrumentation: 'Orchestral strings, brass horn swells, contrabass drone, soft timpani',
    accentHex: '#38BDF8',
    licenseStatus: 'original-marvelverse-composition',
    licensedTrackUrl: null,
  },
  xmen: {
    id: 'xmen',
    title: 'Amber Sanctuary',
    universeLabel: 'X-Men Continuity',
    subtitle: 'Atmospheric brass pulse, poignant minor strings & nocturnal synth',
    assetUrl: '/audio/soundscapes/xmen-amber-sanctuary.mp3',
    durationSeconds: 24,
    musicalKey: 'C Minor',
    instrumentation: 'Cellos, French horn chords, muted percussion, dark warm pads',
    accentHex: '#F59E0B',
    licenseStatus: 'original-marvelverse-composition',
    licensedTrackUrl: null,
  },
  spiderman: {
    id: 'spiderman',
    title: 'Metropolis Web',
    universeLabel: 'Spider-Man Continuities',
    subtitle: 'Soaring urban strings, emotional piano shimmer & skyline warmth',
    assetUrl: '/audio/soundscapes/spiderman-metropolis-web.mp3',
    durationSeconds: 24,
    musicalKey: 'F Major / D Minor',
    instrumentation: 'Sweeping violins, acoustic piano arpeggios, warm low brass',
    accentHex: '#EF4444',
    licenseStatus: 'original-marvelverse-composition',
    licensedTrackUrl: null,
  },
  'fantastic-four': {
    id: 'fantastic-four',
    title: 'Cosmic Frontier',
    universeLabel: 'Fantastic Four Frontier',
    subtitle: 'Retro-futuristic wonder synths, soaring strings & celestial chimes',
    assetUrl: '/audio/soundscapes/fantastic-four-cosmic-frontier.mp3',
    durationSeconds: 24,
    musicalKey: 'Eb Major',
    instrumentation: 'Lydian strings, analog space synthesizers, celesta shimmer',
    accentHex: '#60A5FA',
    licenseStatus: 'original-marvelverse-composition',
    licensedTrackUrl: null,
  },
  'sony-ssu': {
    id: 'sony-ssu',
    title: 'Obsidian Pulse',
    universeLabel: 'Sony Spider-Man / Venom',
    subtitle: 'Dark nocturnal bass drone, brooding low brass & symbiote sub-pulse',
    assetUrl: '/audio/soundscapes/sony-ssu-obsidian-pulse.mp3',
    durationSeconds: 24,
    musicalKey: 'G Minor',
    instrumentation: 'Sub-bass pulse, dark low strings, metallic percussion haze',
    accentHex: '#A855F7',
    licenseStatus: 'original-marvelverse-composition',
    licensedTrackUrl: null,
  },
  'cosmic-multiverse': {
    id: 'cosmic-multiverse',
    title: 'Multiverse Nexus',
    universeLabel: 'Cosmic Multiverse',
    subtitle: 'Ethereal space ambience, crystalline harmonic shimmer & deep cosmos',
    assetUrl: '/audio/soundscapes/cosmic-multiverse-nexus.mp3',
    durationSeconds: 24,
    musicalKey: 'A Minor',
    instrumentation: 'Cosmic choir pads, astral chimes, deep nebula bass, gentle pulse',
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
 * Sixteen original 10.5-second studio-mastered movie motif previews
 * stored in `/public/audio/previews/`.
 * Every composition is 100% original to MARVELVERSE (zero copyrighted film scores).
 */
export const MOVIE_MOTIF_PROFILES: Record<string, MovieMotifProfile> = {
  'iron-man-arc-forge': {
    motifId: 'iron-man-arc-forge',
    motifTitle: 'Arc Forge Overture',
    assetUrl: '/audio/previews/iron-man-arc-forge.mp3',
    durationSeconds: 10.5,
    genreProfile: 'Futuristic Heroic Metallic Orchestral',
    moodTags: ['Heroic', 'Metallic', 'High-Tech'],
    instrumentation: 'Metallic synth brass, driving strings, resonant anvil percussion',
  },
  'avengers-endgame-legacy': {
    motifId: 'avengers-endgame-legacy',
    motifTitle: 'Assembled Legacy Elegy',
    assetUrl: '/audio/previews/avengers-endgame-legacy.mp3',
    durationSeconds: 10.5,
    genreProfile: 'Emotional Heroic Orchestral Finale',
    moodTags: ['Emotional', 'Heroic', 'Monumental'],
    instrumentation: 'Soaring horn melody, full string orchestra, deep cinematic drums',
  },
  'doctor-strange-sanctum-prism': {
    motifId: 'doctor-strange-sanctum-prism',
    motifTitle: 'Sanctum Dimensional Prism',
    assetUrl: '/audio/previews/doctor-strange-sanctum-prism.mp3',
    durationSeconds: 10.5,
    genreProfile: 'Mystical Dimensional Soundscape',
    moodTags: ['Mystical', 'Arcane', 'Dimensional'],
    instrumentation: 'Harpsichord-like chimes, Phrygian strings, ethereal reverse shimmer',
  },
  'guardians-cosmic-odyssey': {
    motifId: 'guardians-cosmic-odyssey',
    motifTitle: 'Starlight Cosmic Odyssey',
    assetUrl: '/audio/previews/guardians-cosmic-odyssey.mp3',
    durationSeconds: 10.5,
    genreProfile: 'Cosmic Adventure Synth-Orchestra',
    moodTags: ['Cosmic', 'Adventurous', 'Uplifting'],
    instrumentation: 'Warm analog synth pulse, soaring brass leads, nebula pads',
  },
  'black-panther-vibranium-drums': {
    motifId: 'black-panther-vibranium-drums',
    motifTitle: 'Vibranium Citadel Drums',
    assetUrl: '/audio/previews/black-panther-vibranium-drums.mp3',
    durationSeconds: 10.5,
    genreProfile: 'Regal Orchestral Percussion',
    moodTags: ['Regal', 'Percussive', 'Powerful'],
    instrumentation: 'Poly-rhythmic cinematic drums, royal horns, resonant strings',
  },
  'spiderman-no-way-home-heart': {
    motifId: 'spiderman-no-way-home-heart',
    motifTitle: 'Skyline Heart & Responsibility',
    assetUrl: '/audio/previews/spiderman-no-way-home-heart.mp3',
    durationSeconds: 10.5,
    genreProfile: 'Emotional Superhero Orchestral',
    moodTags: ['Emotional', 'Soaring', 'Heartfelt'],
    instrumentation: 'Lyrical piano lead, swelling strings, hopeful French horns',
  },
  'spiderverse-kinetic-dimension': {
    motifId: 'spiderverse-kinetic-dimension',
    motifTitle: 'Kinetic Dimension Leap',
    assetUrl: '/audio/previews/spiderverse-kinetic-dimension.mp3',
    durationSeconds: 10.5,
    genreProfile: 'Kinetic Urban Multiverse Pulse',
    moodTags: ['Kinetic', 'Vibrant', 'Modern'],
    instrumentation: 'Sub-bass groove, prismatic synth arpeggios, crisp electronic percussion',
  },
  'captain-america-shield-honor': {
    motifId: 'captain-america-shield-honor',
    motifTitle: 'Vanguard Shield Fanfare',
    assetUrl: '/audio/previews/captain-america-shield-honor.mp3',
    durationSeconds: 10.5,
    genreProfile: 'Noble Brass & Tactical Strings',
    moodTags: ['Noble', 'Tactical', 'Resolute'],
    instrumentation: 'Noble brass fanfare, steady snare pulse, resolute low strings',
  },
  'thor-asgard-thunder': {
    motifId: 'thor-asgard-thunder',
    motifTitle: 'Bifrost Thunder Hymn',
    assetUrl: '/audio/previews/thor-asgard-thunder.mp3',
    durationSeconds: 10.5,
    genreProfile: 'Mythic Norse Orchestral',
    moodTags: ['Mythic', 'Thunderous', 'Celestial'],
    instrumentation: 'Deep thunder percussion, mythic horns, shimmering celestial choir',
  },
  'hulk-gamma-colossus': {
    motifId: 'hulk-gamma-colossus',
    motifTitle: 'Gamma Colossus Pulse',
    assetUrl: '/audio/previews/hulk-gamma-colossus.mp3',
    durationSeconds: 10.5,
    genreProfile: 'Heavy Dramatic Bass & Percussion',
    moodTags: ['Intense', 'Heavy', 'Visceral'],
    instrumentation: 'Sub-octave brass, pounding low drums, tense string tremolo',
  },
  'antman-quantum-clockwork': {
    motifId: 'antman-quantum-clockwork',
    motifTitle: 'Quantum Clockwork Heist',
    assetUrl: '/audio/previews/antman-quantum-clockwork.mp3',
    durationSeconds: 10.5,
    genreProfile: 'Playful Precision Quantum Suite',
    moodTags: ['Clever', 'Rhythmic', 'Quantum'],
    instrumentation: 'Pizzicato-style plucks, crisp clockwork chimes, nimble bassline',
  },
  'shang-chi-ten-rings-resonance': {
    motifId: 'shang-chi-ten-rings-resonance',
    motifTitle: 'Ten Rings Resonance',
    assetUrl: '/audio/previews/shang-chi-ten-rings-resonance.mp3',
    durationSeconds: 10.5,
    genreProfile: 'Pentatonic Martial Orchestral',
    moodTags: ['Graceful', 'Mystic', 'Heroic'],
    instrumentation: 'Pentatonic chime harmonics, sweeping strings, ceremonial taiko hits',
  },
  'xmen-mutant-elegy': {
    motifId: 'xmen-mutant-elegy',
    motifTitle: 'Mutant Sanctuary Elegy',
    assetUrl: '/audio/previews/xmen-mutant-elegy.mp3',
    durationSeconds: 10.5,
    genreProfile: 'Poignant Dramatic Mutant Orchestra',
    moodTags: ['Dramatic', 'Poignant', 'Resilient'],
    instrumentation: 'Brooding cello melody, amber brass swells, atmospheric pulse',
  },
  'deadpool-chaos-overture': {
    motifId: 'deadpool-chaos-overture',
    motifTitle: 'Crimson Chaos Overture',
    assetUrl: '/audio/previews/deadpool-chaos-overture.mp3',
    durationSeconds: 10.5,
    genreProfile: 'Bold Irreverent Synth-Brass Punch',
    moodTags: ['Energetic', 'Bold', 'Kinetic'],
    instrumentation: 'Punchy brass stabs, energetic synth bass, crisp percussive drive',
  },
  'fantastic-four-first-steps-wonder': {
    motifId: 'fantastic-four-first-steps-wonder',
    motifTitle: 'First Steps Celestial Wonder',
    assetUrl: '/audio/previews/fantastic-four-first-steps-wonder.mp3',
    durationSeconds: 10.5,
    genreProfile: 'Optimistic Retro-Futuristic Space',
    moodTags: ['Wonder', 'Optimistic', 'Exploratory'],
    instrumentation: 'Lydian orchestral swell, retro space synth, crystalline bells',
  },
  'venom-nocturnal-symbiote': {
    motifId: 'venom-nocturnal-symbiote',
    motifTitle: 'Nocturnal Symbiote Tension',
    assetUrl: '/audio/previews/venom-nocturnal-symbiote.mp3',
    durationSeconds: 10.5,
    genreProfile: 'Dark Nocturnal Thriller Atmosphere',
    moodTags: ['Dark', 'Nocturnal', 'Brooding'],
    instrumentation: 'Deep distorted bass drone, ominous low brass, nocturnal tension hits',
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
  'x-men-origins-wolverine-2009': { motifId: 'hulk-gamma-colossus', soundscapeId: 'xmen', playbackRate: 0.99 },
  'x-men-first-class-2011': { motifId: 'xmen-mutant-elegy', soundscapeId: 'xmen', playbackRate: 1.02 },
  'the-wolverine-2013': { motifId: 'shang-chi-ten-rings-resonance', soundscapeId: 'xmen', playbackRate: 0.97 },
  'x-men-days-of-future-past-2014': { motifId: 'xmen-mutant-elegy', soundscapeId: 'xmen', playbackRate: 1.01 },
  'deadpool-2016': { motifId: 'deadpool-chaos-overture', soundscapeId: 'xmen', playbackRate: 1.02 },
  'x-men-apocalypse-2016': { motifId: 'xmen-mutant-elegy', soundscapeId: 'xmen', playbackRate: 0.965 },
  'logan-2017': { motifId: 'xmen-mutant-elegy', soundscapeId: 'xmen', playbackRate: 0.955 },
  'deadpool-2-2018': { motifId: 'deadpool-chaos-overture', soundscapeId: 'xmen', playbackRate: 0.985 },
  'dark-phoenix-2019': { motifId: 'thor-asgard-thunder', soundscapeId: 'xmen', playbackRate: 0.97 },
  'the-new-mutants-2020': { motifId: 'venom-nocturnal-symbiote', soundscapeId: 'xmen', playbackRate: 1.02 },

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
  'madame-web-2024': { motifId: 'doctor-strange-sanctum-prism', soundscapeId: 'sony-ssu', playbackRate: 0.985 },
  'venom-the-last-dance-2024': { motifId: 'venom-nocturnal-symbiote', soundscapeId: 'sony-ssu', playbackRate: 0.99 },
  'kraven-the-hunter-2024': { motifId: 'black-panther-vibranium-drums', soundscapeId: 'sony-ssu', playbackRate: 0.96 },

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
