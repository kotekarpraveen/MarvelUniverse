import { MOVIE_BY_ID, MOVIES, SERIES } from './index';
import type { Movie } from '../types/multiverse';

export type ContinuityBranchId =
  | 'mcu-main'
  | 'fox-xmen'
  | 'raimi-spiderman'
  | 'webb-spiderman'
  | 'fox-fantastic-four'
  | 'sony-ssu'
  | 'animated-spiderverse'
  | 'independent-marvel';

export interface ContinuityBranchSpec {
  id: ContinuityBranchId;
  name: string;
  shortName: string;
  designation: string;
  studioLabel: string;
  isMcuCanon: boolean;
  canonLabel: string;
  span: string;
  accentHex: string;
  summary: string;
  canonBoundaryNote: string;
  linkedUniverseId: string;
  movieIds: string[];
  crossoverMovieIds: string[];
}

export interface MultiverseCrossoverBridge {
  id: string;
  movieId: string;
  title: string;
  year: number;
  fromBranchId: ContinuityBranchId;
  toBranchIds: ContinuityBranchId[];
  bridgeLabel: string;
  canonBasis: 'Official On-Screen Crossover';
  explanation: string;
}

export interface MultiverseConceptEntry {
  id: string;
  term: string;
  canonLabel: 'Official MCU Canon Concept' | 'Film Continuity Concept';
  shortDefinition: string;
  plainExplanation: string;
  onScreenOrigin: string;
  exampleMovieIds: string[];
}

export type WatchPathId = 'doomsday-prep' | 'mcu-starter' | 'mcu-complete';

export type WatchPathTierId =
  | 'essential-mcu'
  | 'important-multiverse'
  | 'optional-legacy';

export interface WatchPathEntry {
  movieId: string;
  tier: WatchPathTierId;
  stepNumber: number;
  reason: string;
  canonNote: string;
}

export interface WatchPathTierMeta {
  id: WatchPathTierId;
  label: string;
  shortLabel: string;
  description: string;
  accentHex: string;
}

export interface WatchPathDefinition {
  id: WatchPathId;
  title: string;
  shortTitle: string;
  recommendationLabel: 'Fan-Curated Watch Recommendation' | 'Official Release Sequence';
  subtitle: string;
  editorialDisclosure: string;
  tiers: WatchPathTierMeta[];
  entries: WatchPathEntry[];
}

/**
 * Distinct Marvel film continuities — explicitly separating studio universes
 * so legacy and alternate-studio films are never merged into one MCU timeline.
 */
export const CONTINUITY_BRANCHES: ContinuityBranchSpec[] = [
  {
    id: 'mcu-main',
    name: 'Marvel Cinematic Universe (MCU)',
    shortName: 'MCU (Sacred Timeline)',
    designation: 'Earth-616 / Earth-199999',
    studioLabel: 'Marvel Studios',
    isMcuCanon: true,
    canonLabel: 'Official MCU Canon',
    span: '2008 – 2025 (37 Theatrical Films)',
    accentHex: '#38BDF8',
    summary:
      'The primary interconnected Marvel Studios film saga beginning with Iron Man (2008) across Phases 1–6. Note: The Fantastic Four: First Steps (2025) is an official MCU Phase Six film set on a retro-1960s alternate Earth within the Multiverse Saga.',
    canonBoundaryNote:
      'Official Marvel Studios continuity. Referred to on-screen as Earth-616 in Doctor Strange in the Multiverse of Madness and catalogued as Earth-199999 in Marvel reference handbooks.',
    linkedUniverseId: 'mcu-earth-199999',
    movieIds: [
      'iron-man-2008',
      'the-incredible-hulk-2008',
      'iron-man-2-2010',
      'thor-2011',
      'captain-america-the-first-avenger-2011',
      'the-avengers-2012',
      'iron-man-3-2013',
      'thor-the-dark-world-2013',
      'captain-america-the-winter-soldier-2014',
      'guardians-of-the-galaxy-2014',
      'avengers-age-of-ultron-2015',
      'ant-man-2015',
      'captain-america-civil-war-2016',
      'doctor-strange-2016',
      'guardians-of-the-galaxy-vol-2-2017',
      'spider-man-homecoming-2017',
      'thor-ragnarok-2017',
      'black-panther-2018',
      'avengers-infinity-war-2018',
      'ant-man-and-the-wasp-2018',
      'captain-marvel-2019',
      'avengers-endgame-2019',
      'spider-man-far-from-home-2019',
      'black-widow-2021',
      'shang-chi-2021',
      'eternals-2021',
      'spider-man-no-way-home-2021',
      'doctor-strange-multiverse-of-madness-2022',
      'thor-love-and-thunder-2022',
      'black-panther-wakanda-forever-2022',
      'ant-man-quantumania-2023',
      'guardians-of-the-galaxy-vol-3-2023',
      'the-marvels-2023',
      'deadpool-and-wolverine-2024',
      'captain-america-brave-new-world-2025',
      'thunderbolts-2025',
      'fantastic-four-first-steps-2025',
    ],
    crossoverMovieIds: [
      'spider-man-no-way-home-2021',
      'doctor-strange-multiverse-of-madness-2022',
      'the-marvels-2023',
      'deadpool-and-wolverine-2024',
    ],
  },
  {
    id: 'fox-xmen',
    name: 'Fox X-Men, Wolverine & Deadpool Universe',
    shortName: 'Fox X-Men Universe',
    designation: 'Earth-10005',
    studioLabel: '20th Century Fox',
    isMcuCanon: false,
    canonLabel: 'Separate Continuity · Not MCU',
    span: '2000 – 2020 (13 Fox Films + 2024 Crossover)',
    accentHex: '#E2B76E',
    summary:
      'A standalone mutant universe produced by 20th Century Fox across original, prequel, reset (Days of Future Past), Deadpool, and Logan timelines. It is NOT part of the MCU Sacred Timeline.',
    canonBoundaryNote:
      'Separate Fox studio continuity (Earth-10005). Connected to the MCU multiverse via the TVA and the Void in Deadpool & Wolverine (2024), with an alternate-reality X-Men cameo in The Marvels (2023).',
    linkedUniverseId: 'xmen-earth-10005',
    movieIds: [
      'x-men-2000',
      'x2-2003',
      'x-men-the-last-stand-2006',
      'x-men-origins-wolverine-2009',
      'x-men-first-class-2011',
      'the-wolverine-2013',
      'x-men-days-of-future-past-2014',
      'deadpool-2016',
      'x-men-apocalypse-2016',
      'logan-2017',
      'deadpool-2-2018',
      'dark-phoenix-2019',
      'the-new-mutants-2020',
    ],
    crossoverMovieIds: ['deadpool-and-wolverine-2024', 'the-marvels-2023'],
  },
  {
    id: 'raimi-spiderman',
    name: 'Sam Raimi Spider-Man Universe',
    shortName: 'Raimi Spider-Man',
    designation: 'Earth-96283',
    studioLabel: 'Sony / Columbia Pictures',
    isMcuCanon: false,
    canonLabel: 'Separate Continuity · Not MCU',
    span: '2002 – 2007 (3 Films)',
    accentHex: '#E11D48',
    summary:
      'Sam Raimi’s standalone trilogy starring Tobey Maguire as Peter Parker, with its own New York, Oscorp, and villains—completely separate from MCU events.',
    canonBoundaryNote:
      'Independent Sony/Columbia reality (Earth-96283). Crosses temporarily into MCU Earth-616 through Doctor Strange’s disrupted spell in Spider-Man: No Way Home (2021).',
    linkedUniverseId: 'spider-continuities',
    movieIds: ['spider-man-2002', 'spider-man-2-2004', 'spider-man-3-2007'],
    crossoverMovieIds: ['spider-man-no-way-home-2021'],
  },
  {
    id: 'webb-spiderman',
    name: 'The Amazing Spider-Man Universe',
    shortName: 'Amazing Spider-Man',
    designation: 'Earth-120703',
    studioLabel: 'Sony / Columbia Pictures',
    isMcuCanon: false,
    canonLabel: 'Separate Continuity · Not MCU',
    span: '2012 – 2014 (2 Films)',
    accentHex: '#FB7185',
    summary:
      'Marc Webb’s two-film continuity starring Andrew Garfield as Peter Parker—separate from both the Raimi trilogy and the MCU.',
    canonBoundaryNote:
      'Independent Sony/Columbia reality (Earth-120703). Temporarily pulled into MCU Earth-616 alongside Electro and the Lizard in Spider-Man: No Way Home (2021).',
    linkedUniverseId: 'spider-continuities',
    movieIds: ['the-amazing-spider-man-2012', 'the-amazing-spider-man-2-2014'],
    crossoverMovieIds: ['spider-man-no-way-home-2021'],
  },
  {
    id: 'fox-fantastic-four',
    name: 'Fox Fantastic Four Continuities',
    shortName: 'Fox Fantastic Four',
    designation: 'Earth-121698 & Earth-15866',
    studioLabel: '20th Century Fox',
    isMcuCanon: false,
    canonLabel: 'Separate Continuities · Not MCU',
    span: '2005 – 2015 (2005/2007 Duology + 2015 Reboot)',
    accentHex: '#A855F7',
    summary:
      'Two separate pre-MCU Fox adaptations: Tim Story’s 2005–2007 films (Earth-121698) and Josh Trank’s 2015 reboot (Earth-15866). Neither shares continuity with MCU Phase Six’s The Fantastic Four: First Steps (2025).',
    canonBoundaryNote:
      'Separate pre-MCU continuities. Johnny Storm from the 2005/2007 Fox continuity appears as a pruned variant inside the Void in Deadpool & Wolverine (2024).',
    linkedUniverseId: 'alternate-realities-nexus',
    movieIds: [
      'fantastic-four-2005',
      'fantastic-four-rise-of-the-silver-surfer-2007',
      'fantastic-four-2015',
    ],
    crossoverMovieIds: ['deadpool-and-wolverine-2024'],
  },
  {
    id: 'sony-ssu',
    name: "Sony's Spider-Man / Venom Universe (SSU)",
    shortName: 'Sony Venom / SSU',
    designation: 'Earth-688',
    studioLabel: 'Sony Pictures',
    isMcuCanon: false,
    canonLabel: 'Separate Continuity · Not MCU',
    span: '2018 – 2024 (6 Films)',
    accentHex: '#818CF8',
    summary:
      'Sony’s standalone anti-hero reality featuring Tom Hardy’s Venom trilogy, Morbius, Madame Web, and Kraven the Hunter. These films unfold outside the MCU.',
    canonBoundaryNote:
      'Separate Sony Pictures continuity (Earth-688). Eddie Brock and Venom are briefly displaced into MCU Earth-616 during the No Way Home post-credits spell before returning to Earth-688.',
    linkedUniverseId: 'ssu-earth-688',
    movieIds: [
      'venom-2018',
      'venom-let-there-be-carnage-2021',
      'morbius-2022',
      'madame-web-2024',
      'venom-the-last-dance-2024',
      'kraven-the-hunter-2024',
    ],
    crossoverMovieIds: ['spider-man-no-way-home-2021'],
  },
  {
    id: 'animated-spiderverse',
    name: 'Animated Spider-Verse Continuity',
    shortName: 'Animated Spider-Verse',
    designation: 'Earth-1610B',
    studioLabel: 'Sony Pictures Animation',
    isMcuCanon: false,
    canonLabel: 'Separate Animated Continuity',
    span: '2018 – Present (2 Released Films)',
    accentHex: '#F43F5E',
    summary:
      'Miles Morales’s animated multiverse trilogy spanning Earth-1610B and the Spider-Society. Operates as its own animated continuity with brief visual multiverse nods to live-action worlds.',
    canonBoundaryNote:
      'Independent Sony Pictures Animation continuity referencing the broader Spider-Man multiverse without merging into MCU Sacred Timeline canon.',
    linkedUniverseId: 'spider-continuities',
    movieIds: [
      'spider-man-into-the-spider-verse-2018',
      'spider-man-across-the-spider-verse-2023',
    ],
    crossoverMovieIds: [],
  },
  {
    id: 'independent-marvel',
    name: 'Blade & Standalone Pre-MCU Adaptations',
    shortName: 'Blade & Independent',
    designation: 'Earth-26320 & Standalone Realities',
    studioLabel: 'New Line / Universal / Fox / Sony / Disney',
    isMcuCanon: false,
    canonLabel: 'Independent Non-MCU Realities',
    span: '1998 – 2014 (8 Films)',
    accentHex: '#34D399',
    summary:
      'Pre-MCU and independent Marvel theatrical adaptations—including Wesley Snipes’s Blade trilogy, Ang Lee’s Hulk (2003), Daredevil (2003), The Punisher (2004), Ghost Rider (2007), and Big Hero 6 (2014).',
    canonBoundaryNote:
      'Standalone non-MCU continuities. Wesley Snipes’s Blade returns as a resistance fighter exiled in the Void in Deadpool & Wolverine (2024).',
    linkedUniverseId: 'other-marvel-continuities',
    movieIds: [
      'blade-1998',
      'blade-2-2002',
      'daredevil-2003',
      'hulk-2003',
      'the-punisher-2004',
      'blade-trinity-2004',
      'ghost-rider-2007',
      'big-hero-6-2014',
    ],
    crossoverMovieIds: ['deadpool-and-wolverine-2024'],
  },
];

export const CONTINUITY_BRANCH_BY_ID: Record<ContinuityBranchId, ContinuityBranchSpec> =
  Object.fromEntries(CONTINUITY_BRANCHES.map((b) => [b.id, b])) as Record<
    ContinuityBranchId,
    ContinuityBranchSpec
  >;

export const PRIMARY_SIX_BRANCH_IDS: ContinuityBranchId[] = [
  'mcu-main',
  'fox-xmen',
  'raimi-spiderman',
  'webb-spiderman',
  'fox-fantastic-four',
  'sony-ssu',
];

/**
 * Verified on-screen multiverse crossover events connecting separate film continuities.
 * Only officially released, on-screen crossovers are included—no speculative links.
 */
export const MULTIVERSE_CROSSOVER_BRIDGES: MultiverseCrossoverBridge[] = [
  {
    id: 'bridge-no-way-home',
    movieId: 'spider-man-no-way-home-2021',
    title: 'Spider-Man: No Way Home',
    year: 2021,
    fromBranchId: 'mcu-main',
    toBranchIds: ['raimi-spiderman', 'webb-spiderman', 'sony-ssu'],
    bridgeLabel: 'Memory Spell Multiverse Rift',
    canonBasis: 'Official On-Screen Crossover',
    explanation:
      'Doctor Strange’s botched spell pulls Tobey Maguire’s Spider-Man and villains from Raimi Earth-96283, Andrew Garfield’s Spider-Man and villains from Webb Earth-120703, and (in the mid-credits scene) Eddie Brock / Venom from Sony Earth-688 temporarily into MCU Earth-616.',
  },
  {
    id: 'bridge-multiverse-of-madness',
    movieId: 'doctor-strange-multiverse-of-madness-2022',
    title: 'Doctor Strange in the Multiverse of Madness',
    year: 2022,
    fromBranchId: 'mcu-main',
    toBranchIds: [],
    bridgeLabel: 'Earth-838 Alternate Universe & Incursions',
    canonBasis: 'Official On-Screen Crossover',
    explanation:
      'Formally defines incursions and alternate universes on-screen. Doctor Strange crosses from MCU Earth-616 into Earth-838, a separate MCU-introduced reality whose Illuminati includes alternate-universe variants of Professor X and Reed Richards (distinct from Fox’s Earth-10005 and Fox’s 2005/2015 Fantastic Four worlds).',
  },
  {
    id: 'bridge-the-marvels',
    movieId: 'the-marvels-2023',
    title: 'The Marvels',
    year: 2023,
    fromBranchId: 'mcu-main',
    toBranchIds: ['fox-xmen'],
    bridgeLabel: 'Spatial Tear to Alternate X-Men Reality',
    canonBasis: 'Official On-Screen Crossover',
    explanation:
      'To seal a dimensional rift tearing between realities, Monica Rambeau crosses to the other side and awakens in an unnamed alternate universe alongside Binary and Hank McCoy / Beast (portrayed by Kelsey Grammer; Marvel Studios has not yet confirmed whether this reality is Earth-10005 or a distinct X-Men branch).',
  },
  {
    id: 'bridge-deadpool-wolverine',
    movieId: 'deadpool-and-wolverine-2024',
    title: 'Deadpool & Wolverine',
    year: 2024,
    fromBranchId: 'mcu-main',
    toBranchIds: ['fox-xmen', 'fox-fantastic-four', 'independent-marvel'],
    bridgeLabel: 'TVA & The Void Convergence',
    canonBasis: 'Official On-Screen Crossover',
    explanation:
      'Links Fox’s Earth-10005 directly to the MCU’s Time Variance Authority (TVA). Inside the Void at the End of Time, Deadpool and an alternate Wolverine team up with exiled variants from separate pre-MCU continuities, including Fox’s 2005/2007 Human Torch and Wesley Snipes’s Blade.',
  },
];

/**
 * Six beginner-friendly explanations of core Marvel multiverse concepts.
 */
export const MULTIVERSE_CONCEPTS: MultiverseConceptEntry[] = [
  {
    id: 'sacred-timeline',
    term: 'Sacred Timeline',
    canonLabel: 'Official MCU Canon Concept',
    shortDefinition: 'The primary, isolated MCU timeline originally policed by the TVA.',
    plainExplanation:
      'Introduced in the MCU series Loki, the Sacred Timeline refers to the main Marvel Studios continuity (Earth-616 / Earth-199999) kept separated from diverging timelines so no multiversal war would erupt. Once the TVA stopped pruning branches, parallel realities became openly accessible.',
    onScreenOrigin: 'Introduced in Loki (Season 1) · Referenced in Deadpool & Wolverine (2024)',
    exampleMovieIds: ['avengers-endgame-2019', 'deadpool-and-wolverine-2024'],
  },
  {
    id: 'branch-timeline',
    term: 'Branch Timeline',
    canonLabel: 'Official MCU Canon Concept',
    shortDefinition: 'A new parallel timeline created when an event diverges from its established path.',
    plainExplanation:
      'When time travel or a major decision changes the past—like Loki escaping with the Tesseract during the Avengers’ Time Heist—it does not erase the original future. Instead, it splits off a new branch timeline with its own unfolding history.',
    onScreenOrigin: 'Explained in Avengers: Endgame (2019) & Loki (2021)',
    exampleMovieIds: ['avengers-endgame-2019', 'x-men-days-of-future-past-2014'],
  },
  {
    id: 'variant',
    term: 'Variant',
    canonLabel: 'Official MCU Canon Concept',
    shortDefinition: 'An alternate version of the same person living in another timeline or universe.',
    plainExplanation:
      'A variant shares a character’s identity or mantle across the multiverse, yet can look different, make different choices, or live through completely different events—such as the three Peter Parkers in No Way Home or the alternate Wolverine recruited in Deadpool & Wolverine.',
    onScreenOrigin: 'Defined in Loki (2021), Spider-Man: No Way Home (2021) & Deadpool & Wolverine (2024)',
    exampleMovieIds: [
      'spider-man-no-way-home-2021',
      'doctor-strange-multiverse-of-madness-2022',
      'deadpool-and-wolverine-2024',
    ],
  },
  {
    id: 'alternate-universe',
    term: 'Alternate Universe',
    canonLabel: 'Film Continuity Concept',
    shortDefinition: 'A completely independent film world with its own separate history and continuity.',
    plainExplanation:
      'Films made by other studios—like Fox’s X-Men (Earth-10005), Sam Raimi’s Spider-Man (Earth-96283), Marc Webb’s Amazing Spider-Man (Earth-120703), Fox’s Fantastic Four, and Sony’s Venom (Earth-688)—happen in separate universes, not earlier chapters of the MCU.',
    onScreenOrigin: 'Established across Marvel Studios & legacy studio film continuities',
    exampleMovieIds: ['x-men-2000', 'spider-man-2002', 'venom-2018', 'fantastic-four-first-steps-2025'],
  },
  {
    id: 'incursion',
    term: 'Incursion',
    canonLabel: 'Official MCU Canon Concept',
    shortDefinition: 'A catastrophic collision between two universes caused by dimensional interference.',
    plainExplanation:
      'When someone leaves too large a footprint inside another universe—such as dreamwalking or forcing realities together—the boundary between those two worlds erodes until they collide, threatening the complete destruction of one or both universes.',
    onScreenOrigin: 'Formally defined by Earth-838’s Illuminati in Doctor Strange in the Multiverse of Madness (2022)',
    exampleMovieIds: ['doctor-strange-multiverse-of-madness-2022', 'the-marvels-2023'],
  },
  {
    id: 'multiverse-crossover',
    term: 'Multiverse Crossover',
    canonLabel: 'Film Continuity Concept',
    shortDefinition: 'A story event where separate film continuities temporarily intersect on-screen.',
    plainExplanation:
      'Multiverse crossovers bring characters from different studio continuities into the same story without merging their histories into one timeline. Knowing each character’s home universe makes these crossovers rewarding without requiring you to treat legacy films as MCU canon.',
    onScreenOrigin: 'On-screen in Spider-Man: No Way Home (2021) & Deadpool & Wolverine (2024)',
    exampleMovieIds: ['spider-man-no-way-home-2021', 'deadpool-and-wolverine-2024'],
  },
];

/**
 * Curated Watch Paths — explicitly distinguishing Fan-Curated Watch Recommendations
 * from Official Studio Release Order.
 */
export const WATCH_PATHS: WatchPathDefinition[] = [
  {
    id: 'doomsday-prep',
    title: 'Prepare for Avengers: Doomsday',
    shortTitle: 'Avengers: Doomsday Path',
    recommendationLabel: 'Fan-Curated Watch Recommendation',
    subtitle:
      'A structured 3-tier preparation roadmap built strictly from officially released films to understand the Avengers teams, multiverse rules, and legacy continuities heading into Phase Six.',
    editorialDisclosure:
      'Curated watch recommendation (not an official studio list). Avengers: Doomsday is an upcoming Phase Six film whose full plot remains unverified until release; every movie below is included based on verified, already-released story setups.',
    tiers: [
      {
        id: 'essential-mcu',
        label: 'Tier 1 · Essential MCU Films',
        shortLabel: 'Essential MCU',
        description:
          'Core Marvel Studios films establishing the Avengers, key Phase 4–6 teams (Sam Wilson’s Avengers, Thunderbolts*, Fantastic Four), and the heroes anchoring Earth-616.',
        accentHex: '#38BDF8',
      },
      {
        id: 'important-multiverse',
        label: 'Tier 2 · Important Multiverse Films',
        shortLabel: 'Important Multiverse',
        description:
          'Films that explain how the multiverse works on-screen: variants, dimensional rifts, incursions, the TVA, and the first direct bridges to legacy worlds.',
        accentHex: '#A855F7',
      },
      {
        id: 'optional-legacy',
        label: 'Tier 3 · Optional Legacy Films (Separate Continuities)',
        shortLabel: 'Optional Legacy',
        description:
          'Non-MCU films from Fox and Sony continuities. Not required to follow the main MCU plot, but helpful emotional context for returning multiverse variants.',
        accentHex: '#E2B76E',
      },
    ],
    entries: [
      // Tier 1: Essential MCU Films
      {
        movieId: 'iron-man-2008',
        tier: 'essential-mcu',
        stepNumber: 1,
        reason:
          'Starts the MCU and establishes Tony Stark’s central legacy—especially notable given Robert Downey Jr.’s official casting as Doctor Doom for Doomsday.',
        canonNote: 'Official MCU Phase One · Earth-616',
      },
      {
        movieId: 'the-avengers-2012',
        tier: 'essential-mcu',
        stepNumber: 2,
        reason:
          'Forms the original Avengers team and sets the blueprint for Earth’s heroes uniting against cosmic-scale threats.',
        canonNote: 'Official MCU Phase One · Earth-616',
      },
      {
        movieId: 'captain-america-the-winter-soldier-2014',
        tier: 'essential-mcu',
        stepNumber: 3,
        reason:
          'Introduces Sam Wilson and Bucky Barnes’s pivotal arc—two key leaders heading into Captain America: Brave New World and Thunderbolts*.',
        canonNote: 'Official MCU Phase Two · Earth-616',
      },
      {
        movieId: 'captain-america-civil-war-2016',
        tier: 'essential-mcu',
        stepNumber: 4,
        reason:
          'Fractures the original Avengers and introduces both MCU Spider-Man and Wakanda’s Black Panther into the wider saga.',
        canonNote: 'Official MCU Phase Three · Earth-616',
      },
      {
        movieId: 'doctor-strange-2016',
        tier: 'essential-mcu',
        stepNumber: 5,
        reason:
          'Introduces Stephen Strange and the Mystic Arts, establishing the MCU’s primary defender against dimensional collapse.',
        canonNote: 'Official MCU Phase Three · Earth-616',
      },
      {
        movieId: 'avengers-infinity-war-2018',
        tier: 'essential-mcu',
        stepNumber: 6,
        reason:
          'Unites Earth and cosmic heroes against Thanos and sets up the lasting consequences of the five-year Blip.',
        canonNote: 'Official MCU Phase Three · Earth-616',
      },
      {
        movieId: 'avengers-endgame-2019',
        tier: 'essential-mcu',
        stepNumber: 7,
        reason:
          'Introduces branch-timeline mechanics via the Time Heist, concludes Tony Stark and Steve Rogers’s saga, and hands the shield to Sam Wilson.',
        canonNote: 'Official MCU Phase Three · Earth-616',
      },
      {
        movieId: 'shang-chi-2021',
        tier: 'essential-mcu',
        stepNumber: 8,
        reason:
          'Introduces Shang-Chi and reveals that the Ten Rings are transmitting an unidentified cosmic beacon investigated by Bruce Banner and Carol Danvers.',
        canonNote: 'Official MCU Phase Four · Earth-616',
      },
      {
        movieId: 'black-panther-wakanda-forever-2022',
        tier: 'essential-mcu',
        stepNumber: 9,
        reason:
          'Establishes Shuri as Wakanda’s Black Panther and introduces Namor and the underwater nation of Talokan to Earth-616 geopolitics.',
        canonNote: 'Official MCU Phase Four · Earth-616',
      },
      {
        movieId: 'captain-america-brave-new-world-2025',
        tier: 'essential-mcu',
        stepNumber: 10,
        reason:
          'Follows Sam Wilson’s first theatrical mission as Captain America, introduces Celestial Island adamantium, and explicitly launches efforts to rebuild the Avengers.',
        canonNote: 'Official MCU Phase Five · Earth-616',
      },
      {
        movieId: 'thunderbolts-2025',
        tier: 'essential-mcu',
        stepNumber: 11,
        reason:
          'Assembles Yelena Belova, Bucky Barnes, Red Guardian, Ghost, U.S. Agent, and Sentry into a decisive Phase Five team immediately preceding Phase Six.',
        canonNote: 'Official MCU Phase Five · Earth-616',
      },
      {
        movieId: 'fantastic-four-first-steps-2025',
        tier: 'essential-mcu',
        stepNumber: 12,
        reason:
          'Launches MCU Phase Six by introducing Reed Richards, Sue Storm, Johnny Storm, and Ben Grimm on a retro-1960s alternate Earth directly before Doomsday.',
        canonNote: 'Official MCU Phase Six · Retro-1960s Alternate Earth',
      },

      // Tier 2: Important Multiverse-Related Films
      {
        movieId: 'spider-man-no-way-home-2021',
        tier: 'important-multiverse',
        stepNumber: 13,
        reason:
          'Demonstrates how a fractured spell tears open the barrier between MCU Earth-616 and Sony’s Raimi and Webb Spider-Man continuities.',
        canonNote: 'Official MCU Phase Four · Multiverse Crossover',
      },
      {
        movieId: 'doctor-strange-multiverse-of-madness-2022',
        tier: 'important-multiverse',
        stepNumber: 14,
        reason:
          'Defines incursions, alternate universes (Earth-838), and dreamwalking—the core rules driving the Multiverse Saga’s escalating crisis.',
        canonNote: 'Official MCU Phase Four · Earth-616 & Earth-838',
      },
      {
        movieId: 'ant-man-quantumania-2023',
        tier: 'important-multiverse',
        stepNumber: 15,
        reason:
          'Explores the Quantum Realm outside normal spacetime and shows how multiverse conflicts ripple across parallel realities.',
        canonNote: 'Official MCU Phase Five · Quantum Realm',
      },
      {
        movieId: 'the-marvels-2023',
        tier: 'important-multiverse',
        stepNumber: 16,
        reason:
          'Ends with Monica Rambeau sealing a spatial tear from the opposite side, stranding her in an alternate universe populated by X-Men-linked figures.',
        canonNote: 'Official MCU Phase Five · Multiverse Rift',
      },
      {
        movieId: 'deadpool-and-wolverine-2024',
        tier: 'important-multiverse',
        stepNumber: 17,
        reason:
          'Bridges Fox’s Earth-10005 directly with the TVA and the Void, showing how separate legacy universes interact with the MCU’s multiverse framework.',
        canonNote: 'Official MCU Phase Five · Earth-10005 & The Void',
      },

      // Tier 3: Optional Legacy Films (Separate Non-MCU Continuities)
      {
        movieId: 'x-men-2000',
        tier: 'optional-legacy',
        stepNumber: 18,
        reason:
          'Introduces Fox’s original mutant universe (Earth-10005), Hugh Jackman’s Wolverine, and Patrick Stewart’s Professor X.',
        canonNote: 'Separate Fox Continuity · Not MCU',
      },
      {
        movieId: 'x-men-days-of-future-past-2014',
        tier: 'optional-legacy',
        stepNumber: 19,
        reason:
          'Unites both Fox X-Men generations and demonstrates timeline branching inside Earth-10005.',
        canonNote: 'Separate Fox Continuity · Not MCU',
      },
      {
        movieId: 'logan-2017',
        tier: 'optional-legacy',
        stepNumber: 20,
        reason:
          'Provides the emotional backdrop for Wolverine’s legacy directly referenced throughout Deadpool & Wolverine.',
        canonNote: 'Separate Fox Continuity · Not MCU',
      },
      {
        movieId: 'spider-man-2002',
        tier: 'optional-legacy',
        stepNumber: 21,
        reason:
          'Establishes Tobey Maguire’s Spider-Man and Green Goblin (Earth-96283) for full payoff in Spider-Man: No Way Home.',
        canonNote: 'Separate Raimi Continuity · Not MCU',
      },
      {
        movieId: 'the-amazing-spider-man-2012',
        tier: 'optional-legacy',
        stepNumber: 22,
        reason:
          'Introduces Andrew Garfield’s Peter Parker (Earth-120703) ahead of his multiverse return in No Way Home.',
        canonNote: 'Separate Webb Continuity · Not MCU',
      },
      {
        movieId: 'fantastic-four-2005',
        tier: 'optional-legacy',
        stepNumber: 23,
        reason:
          'Shows the earlier Fox Fantastic Four reality (Earth-121698), clarifying how it differs from MCU Phase Six’s First Steps—plus a Void cameo tie-in.',
        canonNote: 'Separate Fox Continuity · Not MCU',
      },
      {
        movieId: 'venom-2018',
        tier: 'optional-legacy',
        stepNumber: 24,
        reason:
          'Introduces Sony’s separate Earth-688 Venom continuity, which briefly brushes against MCU Earth-616 during No Way Home.',
        canonNote: 'Separate Sony SSU Continuity · Not MCU',
      },
    ],
  },
  {
    id: 'mcu-starter',
    title: 'First-Time Viewer MCU Starter Path',
    shortTitle: 'MCU Starter Path',
    recommendationLabel: 'Fan-Curated Watch Recommendation',
    subtitle:
      'New to Marvel? Start with these 10 milestone MCU films in release order to experience the full arc from Iron Man (2008) through the Multiverse Saga without getting overwhelmed.',
    editorialDisclosure:
      'Curated beginner recommendation focusing strictly on official Marvel Studios MCU films so newcomers can grasp the core story before branching into all 37 MCU entries or separate legacy universes.',
    tiers: [
      {
        id: 'essential-mcu',
        label: 'Core Infinity Saga Foundations',
        shortLabel: 'Infinity Core',
        description: 'The essential pillars from 2008–2019 that introduce the Avengers and conclude the Thanos storyline.',
        accentHex: '#38BDF8',
      },
      {
        id: 'important-multiverse',
        label: 'Modern Multiverse Saga Milestones',
        shortLabel: 'Multiverse Milestones',
        description: 'Key Phase 4–6 films that open the multiverse and set up the current era.',
        accentHex: '#A855F7',
      },
    ],
    entries: [
      {
        movieId: 'iron-man-2008',
        tier: 'essential-mcu',
        stepNumber: 1,
        reason: 'The true starting point of the MCU—self-contained, accessible, and introduces Nick Fury’s Avengers Initiative.',
        canonNote: 'Official MCU Phase One',
      },
      {
        movieId: 'the-avengers-2012',
        tier: 'essential-mcu',
        stepNumber: 2,
        reason: 'Brings Iron Man, Captain America, Thor, Hulk, Black Widow, and Hawkeye together for the first time.',
        canonNote: 'Official MCU Phase One',
      },
      {
        movieId: 'captain-america-the-winter-soldier-2014',
        tier: 'essential-mcu',
        stepNumber: 3,
        reason: 'Redefines the MCU’s grounded spy-thriller stakes and introduces Sam Wilson.',
        canonNote: 'Official MCU Phase Two',
      },
      {
        movieId: 'guardians-of-the-galaxy-2014',
        tier: 'essential-mcu',
        stepNumber: 4,
        reason: 'Opens the cosmic side of the MCU and clearly explains the Infinity Stones.',
        canonNote: 'Official MCU Phase Two',
      },
      {
        movieId: 'captain-america-civil-war-2016',
        tier: 'essential-mcu',
        stepNumber: 5,
        reason: 'Splits the Avengers before Thanos arrives and debuts MCU Spider-Man and Black Panther.',
        canonNote: 'Official MCU Phase Three',
      },
      {
        movieId: 'avengers-infinity-war-2018',
        tier: 'essential-mcu',
        stepNumber: 6,
        reason: 'The culmination of ten years of storytelling across Earth and the cosmos.',
        canonNote: 'Official MCU Phase Three',
      },
      {
        movieId: 'avengers-endgame-2019',
        tier: 'essential-mcu',
        stepNumber: 7,
        reason: 'Concludes the Infinity Saga and introduces timeline branching.',
        canonNote: 'Official MCU Phase Three',
      },
      {
        movieId: 'spider-man-no-way-home-2021',
        tier: 'important-multiverse',
        stepNumber: 8,
        reason: 'The most intuitive on-screen introduction to multiverse crossovers and alternate Peter Parkers.',
        canonNote: 'Official MCU Phase Four',
      },
      {
        movieId: 'doctor-strange-multiverse-of-madness-2022',
        tier: 'important-multiverse',
        stepNumber: 9,
        reason: 'Explains alternate universes and incursions directly.',
        canonNote: 'Official MCU Phase Four',
      },
      {
        movieId: 'fantastic-four-first-steps-2025',
        tier: 'important-multiverse',
        stepNumber: 10,
        reason: 'Launches MCU Phase Six on a fresh retro-1960s alternate Earth.',
        canonNote: 'Official MCU Phase Six',
      },
    ],
  },
  {
    id: 'mcu-complete',
    title: 'Complete MCU Release Order (All 37 Films)',
    shortTitle: 'Complete MCU (37)',
    recommendationLabel: 'Official Release Sequence',
    subtitle:
      'Every official Marvel Studios theatrical release from Iron Man (2008) through The Fantastic Four: First Steps (2025), strictly excluding separate Fox and Sony studio continuities.',
    editorialDisclosure:
      'Official Marvel Studios theatrical release sequence (Phases 1–6). Recommended for viewers who want every detail, post-credits tease, and surprise in original cinema order.',
    tiers: [
      {
        id: 'essential-mcu',
        label: 'Official MCU Theatrical Sequence (Phases 1–6)',
        shortLabel: 'Official MCU',
        description: 'All 37 official Marvel Studios theatrical films in calendar release order.',
        accentHex: '#38BDF8',
      },
    ],
    entries: CONTINUITY_BRANCHES[0].movieIds.map((movieId, idx) => {
      const m = MOVIE_BY_ID[movieId];
      return {
        movieId,
        tier: 'essential-mcu' as WatchPathTierId,
        stepNumber: idx + 1,
        reason: m
          ? `${m.phaseLabel} theatrical chapter (${m.releaseYear}) in the official Marvel Studios release sequence.`
          : 'Official Marvel Studios theatrical chapter.',
        canonNote: m ? `Official MCU · ${m.phaseLabel}` : 'Official MCU',
      };
    }),
  },
];

export const WATCH_PATH_BY_ID: Record<WatchPathId, WatchPathDefinition> =
  Object.fromEntries(WATCH_PATHS.map((p) => [p.id, p])) as Record<
    WatchPathId,
    WatchPathDefinition
  >;

export const OPTIONAL_DOOMSDAY_SERIES_IDS = ['loki-series', 'wandavision-series'];

export function getOptionalDoomsdaySeries() {
  return OPTIONAL_DOOMSDAY_SERIES_IDS.map((id) =>
    SERIES.find((s) => s.id === id),
  ).filter((s): s is (typeof SERIES)[number] => Boolean(s));
}

/**
 * Resolves the exact granular continuity branch for any movie
 * (separating Raimi Spider-Man, Amazing Spider-Man, Fox Fantastic Four, Fox X-Men, Sony SSU, and MCU).
 */
export function getMovieSpecificContinuityBranch(movie: Movie): ContinuityBranchSpec {
  for (const branch of CONTINUITY_BRANCHES) {
    if (branch.movieIds.includes(movie.id)) {
      return branch;
    }
  }
  return CONTINUITY_BRANCH_BY_ID['independent-marvel'];
}

export interface MovieWatchPathStatus {
  path: WatchPathDefinition;
  included: boolean;
  entry: WatchPathEntry | null;
  tierMeta: WatchPathTierMeta | null;
  statusLabel: string;
  guidanceText: string;
}

export function getMovieWatchPathStatus(
  movieId: string,
  pathId: WatchPathId,
): MovieWatchPathStatus {
  const path = WATCH_PATH_BY_ID[pathId];
  const entry = path.entries.find((e) => e.movieId === movieId) ?? null;
  const movie = MOVIE_BY_ID[movieId];

  if (entry) {
    const tierMeta = path.tiers.find((t) => t.id === entry.tier) ?? null;
    const statusLabel =
      entry.tier === 'essential-mcu'
        ? pathId === 'mcu-complete'
          ? `Official MCU Entry #${entry.stepNumber} of ${path.entries.length}`
          : `Essential MCU · Step #${entry.stepNumber}`
        : entry.tier === 'important-multiverse'
          ? `Important Multiverse Film · Step #${entry.stepNumber}`
          : `Optional Legacy Film · Step #${entry.stepNumber}`;
    return {
      path,
      included: true,
      entry,
      tierMeta,
      statusLabel,
      guidanceText: entry.reason,
    };
  }

  const branch = movie ? getMovieSpecificContinuityBranch(movie) : null;
  return {
    path,
    included: false,
    entry: null,
    tierMeta: null,
    statusLabel: branch?.isMcuCanon
      ? 'Optional for This Path (Official MCU)'
      : 'Optional / Separate Continuity',
    guidanceText: branch?.isMcuCanon
      ? `Part of official MCU canon (${movie?.phaseLabel}), though optional if you are following the streamlined ${path.shortTitle}.`
      : `Belongs to ${branch?.name ?? 'a separate studio continuity'} (${branch?.designation ?? 'non-MCU'}), outside the main ${path.shortTitle}.`,
  };
}

export interface AdjacentFilmsResult {
  contextLabel: string;
  previous: Movie | null;
  next: Movie | null;
}

/**
 * Returns the verified previous and next relevant films within the movie's own
 * continuity (never jumping randomly across unrelated studio universes).
 */
export function getMovieAdjacentFilms(
  movieId: string,
  ordering: 'release' | 'chronology' = 'release',
): AdjacentFilmsResult {
  const movie = MOVIE_BY_ID[movieId];
  if (!movie) {
    return { contextLabel: 'Continuity Sequence', previous: null, next: null };
  }

  const branch = getMovieSpecificContinuityBranch(movie);
  const branchMovies = branch.movieIds
    .map((id) => MOVIE_BY_ID[id])
    .filter((m): m is Movie => Boolean(m));

  const sorted =
    ordering === 'chronology'
      ? [...branchMovies].sort((a, b) => a.chronologyOrder - b.chronologyOrder)
      : [...branchMovies].sort(
          (a, b) =>
            new Date(a.releaseDate).getTime() - new Date(b.releaseDate).getTime(),
        );

  const idx = sorted.findIndex((m) => m.id === movieId);
  if (idx === -1) {
    return { contextLabel: branch.shortName, previous: null, next: null };
  }

  return {
    contextLabel:
      ordering === 'chronology'
        ? `${branch.shortName} · Story Chronology`
        : `${branch.shortName} · Release Order`,
    previous: idx > 0 ? sorted[idx - 1] : null,
    next: idx < sorted.length - 1 ? sorted[idx + 1] : null,
  };
}

export function getMcuReleaseMovies(): Movie[] {
  return MOVIES.filter(
    (m) => m.continuityCategory === 'Marvel Cinematic Universe',
  ).sort(
    (a, b) =>
      new Date(a.releaseDate).getTime() - new Date(b.releaseDate).getTime(),
  );
}
