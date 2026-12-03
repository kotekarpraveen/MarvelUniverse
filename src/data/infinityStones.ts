import type { InfinityStoneId } from '../types/multiverse';

export type ScreenDepictionStatus = 'on-screen' | 'off-screen' | 'mid-credits';

export interface StoneMovieConnection {
  movieId: string;
  roleLabel: string;
  connectionReason: string;
  depiction: ScreenDepictionStatus;
}

export interface StoneTransferEvent {
  id: string;
  era: string;
  location: string;
  holder: string;
  containerState: string;
  summary: string;
  movieId?: string;
  depiction: ScreenDepictionStatus;
}

export interface InfinityStoneData {
  id: InfinityStoneId;
  name: string;
  aspect: string;
  colorName: string;
  hex: string;
  secondaryHex: string;
  emissiveHex: string;
  container: string;
  secondaryVessel?: string;
  powers: string[];
  powerSummary: string;
  discovery: string;
  primaryLocation: string;
  history: string;
  acquisitionCondition?: string;
  gauntletSlotOrder: number;
  gauntletSlotName: string;
  connectedCharacterIds: string[];
  movieConnections: StoneMovieConnection[];
  timeline: StoneTransferEvent[];
  mcuCanonNote: string;
}

export interface ThanosQuestStep {
  stepNumber: number;
  stoneId: InfinityStoneId;
  locationName: string;
  sectorLabel: string;
  movieId: string;
  movieContextLabel: string;
  depiction: ScreenDepictionStatus;
  depictionLabel: string;
  previousHolder: string;
  containerTransition: string;
  headline: string;
  narrative: string;
  emotionalTone: 'ominous' | 'confrontation' | 'illusion' | 'solemn' | 'strategic' | 'climactic';
  gauntletSlotName: string;
  mapPosition: [number, number, number];
  planetAccentHex: string;
  planetSecondaryHex: string;
}

export interface TimeHeistMission {
  id: string;
  targetYear: string;
  targetLocation: string;
  teamLabel: string;
  characterIds: string[];
  stonesTargeted: InfinityStoneId[];
  outcomeSummary: string;
  branchNote: string;
  movieId: string;
}

export interface EndgameTimelineChapter {
  id: string;
  eraLabel: string;
  timelineTrack: 'prime-earth-199999' | 'alternate-branch';
  timelineTrackLabel: string;
  title: string;
  summary: string;
  continuityClarification: string;
  movieId: string;
}

/**
 * Verified MCU Film Continuity Dataset for the Six Infinity Stones.
 * Strictly separated from comic-book continuity; every movieId and characterId
 * maps directly to existing records in /src/data/movies.json and /src/data/characters.json.
 */
export const INFINITY_STONES: InfinityStoneData[] = [
  {
    id: 'space',
    name: 'Space Stone',
    aspect: 'Space',
    colorName: 'Blue',
    hex: '#38BDF8',
    secondaryHex: '#1D4ED8',
    emissiveHex: '#2563EB',
    container: 'The Tesseract',
    powers: [
      'Opens instantaneous wormholes across cosmic distances',
      'Manipulates spatial fabric and positional energy',
      'Generates immense clean cosmic power when channeled',
    ],
    powerSummary:
      'Manipulates the fabric of space itself, enabling instantaneous transportation across vast interstellar distances and powering advanced energy weapons.',
    discovery:
      'Safeguarded in Odin’s Vault on Asgard before being left in Tønsberg, Norway, where Johann Schmidt (Red Skull) seized it in 1942.',
    primaryLocation: 'Tønsberg, Norway → Earth → Asgard → Statesman',
    history:
      'Contained inside the crystalline Tesseract, the Space Stone passed from Asgard to Norway before Red Skull weaponized it during World War II. Recovered from the Arctic seabed by Howard Stark, it was later researched at Project P.E.G.A.S.U.S. by Dr. Wendy Lawson—whose experimental light-speed engine infused Carol Danvers with cosmic energy—and then by S.H.I.E.L.D. until Loki stole it in 2012 to open a Chitauri portal over New York. Thor returned it to Odin’s Vault, where Loki quietly took it shortly before Surtur destroyed Asgard, leading to Thanos crushing the Tesseract aboard the Statesman in 2018.',
    gauntletSlotOrder: 2,
    gauntletSlotName: 'Middle Knuckle',
    connectedCharacterIds: [
      'captain-america',
      'loki',
      'thor',
      'nick-fury',
      'captain-marvel',
      'iron-man',
      'thanos',
    ],
    movieConnections: [
      {
        movieId: 'captain-america-the-first-avenger-2011',
        roleLabel: 'World War II Discovery & HYDRA Weaponization',
        connectionReason:
          'Red Skull steals the Tesseract from Tønsberg, Norway; after his final clash with Steve Rogers, it transports Schmidt to Vormir and sinks into the Arctic until Howard Stark recovers it.',
        depiction: 'on-screen',
      },
      {
        movieId: 'captain-marvel-2019',
        roleLabel: 'Project P.E.G.A.S.U.S. & Light-Speed Engine',
        connectionReason:
          'Dr. Wendy Lawson (Mar-Vell) harnesses the Tesseract’s energy in 1989; its explosion grants Carol Danvers her cosmic powers before Goose hides and returns the cube to Nick Fury in 1995.',
        depiction: 'on-screen',
      },
      {
        movieId: 'the-avengers-2012',
        roleLabel: 'Battle of New York Portal',
        connectionReason:
          'Loki steals the Tesseract from S.H.I.E.L.D. to open a wormhole above Manhattan for the Chitauri invasion; afterward, Thor takes both Loki and the Tesseract back to Asgard.',
        depiction: 'on-screen',
      },
      {
        movieId: 'thor-the-dark-world-2013',
        roleLabel: 'Asgardian Safekeeping & Bifrost Repair',
        connectionReason:
          'Following the Battle of New York, the Tesseract rests inside Odin’s Vault (used off-screen to repair the Rainbow Bridge) and is explicitly cited as the reason the Aether cannot be stored in Asgard alongside another Infinity Stone.',
        depiction: 'on-screen',
      },
      {
        movieId: 'thor-ragnarok-2017',
        roleLabel: 'Quiet Removal Before Asgard’s Fall',
        connectionReason:
          'While entering Odin’s Vault to resurrect Surtur, Loki pauses at the Tesseract and secretly takes it before Asgard is destroyed.',
        depiction: 'on-screen',
      },
      {
        movieId: 'avengers-infinity-war-2018',
        roleLabel: 'Tesseract Crushed by Thanos',
        connectionReason:
          'Aboard the Asgardian refugee ship Statesman, Loki reveals the Tesseract to spare Thor; Thanos crushes the blue cube in his hand to extract the Space Stone.',
        depiction: 'on-screen',
      },
      {
        movieId: 'avengers-endgame-2019',
        roleLabel: '2012 Escape & 1970 Camp Lehigh Heist',
        connectionReason:
          'After an alternate 2012 Loki escapes with the Tesseract, Tony Stark and Steve Rogers travel to 1970 Camp Lehigh to borrow an alternate Space Stone, which Steve later returns.',
        depiction: 'on-screen',
      },
    ],
    timeline: [
      {
        id: 'space-1942',
        era: '1942 – 1945',
        location: 'Tønsberg, Norway → Arctic Ocean',
        holder: 'Johann Schmidt (Red Skull) → Howard Stark',
        containerState: 'Tesseract (intact)',
        summary:
          'HYDRA seizes the Tesseract from Tønsberg; it banishes Red Skull to Vormir and is recovered from the seabed by Howard Stark.',
        movieId: 'captain-america-the-first-avenger-2011',
        depiction: 'on-screen',
      },
      {
        id: 'space-1995',
        era: '1989 – 1995',
        location: 'Project P.E.G.A.S.U.S. & Mar-Vell’s Orbital Lab',
        holder: 'Dr. Wendy Lawson → Nick Fury / S.H.I.E.L.D.',
        containerState: 'Tesseract (intact)',
        summary:
          'Powers Mar-Vell’s light-speed engine, catalyzes Carol Danvers’s powers, and returns to S.H.I.E.L.D. custody in 1995.',
        movieId: 'captain-marvel-2019',
        depiction: 'on-screen',
      },
      {
        id: 'space-2012',
        era: 'May 2012',
        location: 'Joint Dark Energy Mission → Stark Tower → Asgard',
        holder: 'Loki → Thor / Odin’s Vault',
        containerState: 'Tesseract (intact)',
        summary:
          'Loki uses the Tesseract to open the Chitauri wormhole over New York; Thor returns it to Odin’s Vault after Loki’s defeat.',
        movieId: 'the-avengers-2012',
        depiction: 'on-screen',
      },
      {
        id: 'space-2017',
        era: 'Late 2017',
        location: 'Odin’s Vault, Asgard → Statesman',
        holder: 'Loki',
        containerState: 'Tesseract (intact)',
        summary:
          'Loki takes the Tesseract from Odin’s Vault moments before Surtur destroys Asgard.',
        movieId: 'thor-ragnarok-2017',
        depiction: 'on-screen',
      },
      {
        id: 'space-2018',
        era: '2018',
        location: 'Statesman (Deep Space) → The Garden',
        holder: 'Thanos',
        containerState: 'Tesseract crushed → Raw Space Stone',
        summary:
          'Thanos shatters the Tesseract, slots the Space Stone into the Infinity Gauntlet, executes the Snap, and later destroys the stone on The Garden.',
        movieId: 'avengers-infinity-war-2018',
        depiction: 'on-screen',
      },
      {
        id: 'space-2023',
        era: '2023 (via 1970 Branch)',
        location: 'Alternate 1970 Camp Lehigh → 2023 Avengers Compound → Returned',
        holder: 'Tony Stark & Steve Rogers → Returned to 1970',
        containerState: 'Alternate Tesseract extracted & returned',
        summary:
          'Retrieved from an alternate 1970 S.H.I.E.L.D. bunker for the Time Heist, used in the Blip reversal, and returned by Steve Rogers.',
        movieId: 'avengers-endgame-2019',
        depiction: 'on-screen',
      },
    ],
    mcuCanonNote:
      'In MCU films, the Space Stone is blue (whereas in Marvel Comics the Space Gem was historically purple).',
  },
  {
    id: 'mind',
    name: 'Mind Stone',
    aspect: 'Mind',
    colorName: 'Yellow',
    hex: '#FACC15',
    secondaryHex: '#CA8A04',
    emissiveHex: '#EAB308',
    container: "Loki's Scepter",
    secondaryVessel: "Vision's Forehead",
    powers: [
      'Subjugates and rewrites human consciousness on contact',
      'Enhances mental, psionic, and analytical capacities',
      'Generates synthetic consciousness and focused solar energy beams',
    ],
    powerSummary:
      'Governs consciousness and intellect—capable of mind manipulation, unlocking latent mental abilities, and birthing artificial sentience.',
    discovery:
      'Originally in Thanos’s possession inside the Chitauri Scepter, which he lent to Loki ahead of the 2012 invasion of Earth.',
    primaryLocation: "Loki's Scepter → HYDRA Sokovia Base → Vision → Wakanda",
    history:
      'Thanos entrusted the Mind Stone—concealed inside a blue jewel atop a Chitauri Scepter—to Loki for the invasion of Earth. After the Battle of New York, HYDRA agents infiltrated S.H.I.E.L.D. and moved the Scepter to Baron Wolfgang von Strucker’s Sokovian fortress, where its energy amplified Wanda and Pietro Maximoff’s abilities. Recovered by the Avengers in 2015, its neural architecture inspired Ultron before Tony Stark, Bruce Banner, and Thor combined it with J.A.R.V.I.S. to awaken Vision. In 2018, Thanos reversed Wanda’s destruction of the stone in Wakanda and tore it from Vision to complete the Gauntlet.',
    gauntletSlotOrder: 6,
    gauntletSlotName: 'Center Back-of-Hand Crest',
    connectedCharacterIds: [
      'loki',
      'scarlet-witch',
      'iron-man',
      'hulk',
      'captain-america',
      'thanos',
    ],
    movieConnections: [
      {
        movieId: 'the-avengers-2012',
        roleLabel: "Loki's Scepter & Mind Control",
        connectionReason:
          'Thanos provides Loki with the Scepter containing the Mind Stone, which Loki uses to control Clint Barton and Erik Selvig during the Battle of New York.',
        depiction: 'on-screen',
      },
      {
        movieId: 'captain-america-the-winter-soldier-2014',
        roleLabel: 'HYDRA Custody & The Maximoff Twins',
        connectionReason:
          'In the mid-credits sequence, Baron Strucker possesses Loki’s Scepter inside a HYDRA research base in Sokovia, where Wanda and Pietro Maximoff are held following Scepter experiments.',
        depiction: 'mid-credits',
      },
      {
        movieId: 'avengers-age-of-ultron-2015',
        roleLabel: 'Unveiling the Mind Stone & Birth of Vision',
        connectionReason:
          'The Avengers recover the Scepter; Ultron shatters its blue casing to reveal the yellow Mind Stone, which is ultimately embedded in Vision’s forehead.',
        depiction: 'on-screen',
      },
      {
        movieId: 'captain-america-civil-war-2016',
        roleLabel: 'Vision’s Ongoing Bond with the Stone',
        connectionReason:
          'Vision reflects on not yet fully understanding the Mind Stone embedded in his brow, while Wanda demonstrates she can manipulate the stone’s energy.',
        depiction: 'on-screen',
      },
      {
        movieId: 'avengers-infinity-war-2018',
        roleLabel: 'Battle of Wakanda & Final Stone Claimed',
        connectionReason:
          'Shuri attempts to separate Vision from the Mind Stone in Wakanda; after Wanda shatters it to stop Thanos, Thanos rewinds time and rips it from Vision’s forehead.',
        depiction: 'on-screen',
      },
      {
        movieId: 'avengers-endgame-2019',
        roleLabel: '2012 Stark Tower Scepter Heist',
        connectionReason:
          'Steve Rogers deceives HYDRA’s STRIKE team in an alternate 2012 Stark Tower elevator to retrieve the Scepter, and later returns the stone to 2012.',
        depiction: 'on-screen',
      },
    ],
    timeline: [
      {
        id: 'mind-2012',
        era: 'May 2012',
        location: 'Sanctuary → New York City',
        holder: 'Thanos → Loki → S.H.I.E.L.D. / HYDRA',
        containerState: "Loki's Scepter (blue casing)",
        summary:
          'Thanos lends the Scepter to Loki for the invasion of Earth; after Loki’s capture, covert HYDRA operatives secure it.',
        movieId: 'the-avengers-2012',
        depiction: 'on-screen',
      },
      {
        id: 'mind-2014',
        era: '2014',
        location: 'HYDRA Research Base, Sokovia',
        holder: 'Baron Wolfgang von Strucker',
        containerState: "Loki's Scepter",
        summary:
          'HYDRA conducts human experiments with the Scepter, unlocking Wanda and Pietro Maximoff’s abilities.',
        movieId: 'captain-america-the-winter-soldier-2014',
        depiction: 'mid-credits',
      },
      {
        id: 'mind-2015',
        era: '2015',
        location: 'Avengers Tower → Seoul → Sokovia',
        holder: 'Avengers → Ultron → Vision',
        containerState: 'Scepter shattered → Embedded in Vision',
        summary:
          'Ultron frees the yellow Mind Stone from the Scepter; the Avengers awaken Vision with the stone mounted in his forehead.',
        movieId: 'avengers-age-of-ultron-2015',
        depiction: 'on-screen',
      },
      {
        id: 'mind-2018',
        era: '2018',
        location: 'Wakanda → The Garden',
        holder: 'Vision → Thanos',
        containerState: 'Removed from Vision → Gauntlet Crest',
        summary:
          'Thanos reverses Wanda’s destruction of the stone using the Time Stone, tears it from Vision, executes the Snap, and destroys the stone weeks later.',
        movieId: 'avengers-infinity-war-2018',
        depiction: 'on-screen',
      },
      {
        id: 'mind-2023',
        era: '2023 (via 2012 Branch)',
        location: 'Alternate 2012 Stark Tower → 2023 Avengers Compound → Returned',
        holder: 'Steve Rogers → Returned to 2012',
        containerState: 'Alternate Scepter retrieved & returned',
        summary:
          'Borrowed during the 2012 New York Time Heist, used in the Nano Gauntlet, and returned by Captain America.',
        movieId: 'avengers-endgame-2019',
        depiction: 'on-screen',
      },
    ],
    mcuCanonNote:
      'In the MCU, the Mind Stone is yellow and housed initially inside Loki’s blue-gemmed Scepter (in comics the Mind Gem was blue).',
  },
  {
    id: 'reality',
    name: 'Reality Stone',
    aspect: 'Reality',
    colorName: 'Red',
    hex: '#EF4444',
    secondaryHex: '#991B1B',
    emissiveHex: '#DC2626',
    container: 'The Aether (Fluid Form)',
    powers: [
      'Reshapes matter, physics, and perception at will',
      'Manifests as dark crimson fluid energy or solid crystalline stone',
      'Creates convincing localized illusions and transmutes objects',
    ],
    powerSummary:
      'Alters matter and physical reality itself—capable of converting living beings and matter into dark energy or rewriting local reality.',
    discovery:
      'Wielded millennia ago by Malekith the Dark Elf until Asgard’s King Bor sealed the Aether in a hidden pocket realm; rediscovered by Jane Foster in 2013.',
    primaryLocation: 'Ancient Hidden Realm → London → Knowhere',
    history:
      'Unlike the other stones, the Reality Stone spent millennia in a shifting, parasitic liquid form known as the Aether. When Malekith attempted to plunge the Nine Realms back into darkness during an ancient Convergence, Odin’s father Bor hid the Aether away. During the 2013 Convergence, Jane Foster accidentally absorbed it in London, drawing Malekith back to Asgard and Greenwich. After Thor defeated Malekith, Volstagg and Lady Sif delivered the Aether to Taneleer Tivan (The Collector) on Knowhere so two stones would not remain together on Asgard. Thanos raided Knowhere in 2018, solidifying the Aether into the crimson Reality Stone.',
    gauntletSlotOrder: 3,
    gauntletSlotName: 'Ring Knuckle',
    connectedCharacterIds: ['thor', 'loki', 'star-lord', 'thanos'],
    movieConnections: [
      {
        movieId: 'thor-the-dark-world-2013',
        roleLabel: 'The Aether & Convergence Crisis',
        connectionReason:
          'Jane Foster absorbs the fluid Aether during the 2013 Convergence; Thor defeats Malekith in Greenwich, and Volstagg and Sif entrust the Aether to The Collector on Knowhere in the mid-credits scene.',
        depiction: 'on-screen',
      },
      {
        movieId: 'avengers-infinity-war-2018',
        roleLabel: 'Ambush on Knowhere',
        connectionReason:
          'Thanos takes the Aether from The Collector on Knowhere, condenses it into the solid Reality Stone, and uses a false illusion of Knowhere to ambush the Guardians and abduct Gamora.',
        depiction: 'on-screen',
      },
      {
        movieId: 'avengers-endgame-2019',
        roleLabel: '2013 Asgard Aether Extraction',
        connectionReason:
          'Thor and Rocket travel to alternate 2013 Asgard during the Time Heist to extract the Aether from Jane Foster; Steve Rogers later returns it to 2013.',
        depiction: 'on-screen',
      },
    ],
    timeline: [
      {
        id: 'reality-ancient',
        era: 'Millennia BCE',
        location: 'Svartalfheim → Hidden Pocket Realm',
        holder: 'Malekith → Sealed by King Bor',
        containerState: 'The Aether (fluid dark matter)',
        summary:
          'King Bor defeats the Dark Elves and hides the Aether where it cannot be easily found.',
        movieId: 'thor-the-dark-world-2013',
        depiction: 'on-screen',
      },
      {
        id: 'reality-2013',
        era: '2013',
        location: 'London → Asgard → Greenwich → Knowhere',
        holder: 'Jane Foster → Malekith → The Collector',
        containerState: 'The Aether (containment vessel on Knowhere)',
        summary:
          'After Thor stops Malekith during the Convergence, Volstagg and Sif place the Aether in The Collector’s vault on Knowhere.',
        movieId: 'thor-the-dark-world-2013',
        depiction: 'on-screen',
      },
      {
        id: 'reality-2018',
        era: '2018',
        location: 'Knowhere → The Garden',
        holder: 'Thanos',
        containerState: 'Solidified into crimson Reality Stone',
        summary:
          'Thanos claims the stone from The Collector, deceives the Guardians on Knowhere, executes the Snap, and later destroys the stone on The Garden.',
        movieId: 'avengers-infinity-war-2018',
        depiction: 'on-screen',
      },
      {
        id: 'reality-2023',
        era: '2023 (via 2013 Branch)',
        location: 'Alternate 2013 Asgard → 2023 Avengers Compound → Returned',
        holder: 'Rocket & Thor → Returned to 2013',
        containerState: 'Extracted fluid Aether solidified in Nano Gauntlet',
        summary:
          'Rocket extracts the Aether from alternate 2013 Jane Foster during the Time Heist; Steve Rogers returns it after the final battle.',
        movieId: 'avengers-endgame-2019',
        depiction: 'on-screen',
      },
    ],
    mcuCanonNote:
      'The MCU uniquely introduced the Reality Stone as a fluid dark-matter substance called the Aether before Thanos condensed it into a solid stone.',
  },
  {
    id: 'power',
    name: 'Power Stone',
    aspect: 'Power',
    colorName: 'Purple',
    hex: '#A855F7',
    secondaryHex: '#6B21A8',
    emissiveHex: '#9333EA',
    container: 'The Orb',
    powers: [
      'Unleashes catastrophic violet cosmic energy capable of scouring planetary surfaces',
      'Amplifies physical strength, durability, and melee shockwaves',
      'Overwhelms mortal biology unless contained or shared across powerful beings',
    ],
    powerSummary:
      'Contains immense raw destructive cosmic energy capable of obliterating entire civilizations and amplifying both physical force and the other stones.',
    discovery:
      'Once wielded by the Celestial Eson the Searcher before being locked inside the metallic Orb within the Temple Vault on Morag.',
    primaryLocation: 'Morag → Knowhere → Xandar',
    history:
      'As Taneleer Tivan demonstrated to the Guardians of the Galaxy, the Power Stone reacts violently with organic matter and was once used by the Celestial Eson the Searcher to judge an entire world. Sealed inside the Orb on the flooded planet Morag for centuries, it was stolen by Peter Quill in 2014 and pursued by Ronan the Accuser under Thanos’s orders. After the Guardians linked hands on Xandar to survive its surge and destroy Ronan, Nova Prime secured the stone inside the Nova Corps vault—until Thanos decimated Xandar off-screen just before Avengers: Infinity War.',
    gauntletSlotOrder: 1,
    gauntletSlotName: 'Index Knuckle',
    connectedCharacterIds: ['star-lord', 'thanos', 'thor'],
    movieConnections: [
      {
        movieId: 'guardians-of-the-galaxy-2014',
        roleLabel: 'The Orb on Morag & Battle of Xandar',
        connectionReason:
          'Peter Quill retrieves the Orb from Morag; The Collector reveals the origins of the Infinity Stones, and the Guardians defeat Ronan to place the Power Stone under Nova Corps protection on Xandar.',
        depiction: 'on-screen',
      },
      {
        movieId: 'avengers-infinity-war-2018',
        roleLabel: 'First Stone in Thanos’s Gauntlet (Post-Xandar)',
        connectionReason:
          'Thanos already wears the Power Stone when boarding the Statesman; Thor later states Thanos decimated Xandar off-screen a week earlier to take it.',
        depiction: 'off-screen',
      },
      {
        movieId: 'avengers-endgame-2019',
        roleLabel: '2014 Morag Retrieval & Final Battle',
        connectionReason:
          'War Machine and Nebula retrieve the alternate 2014 Orb on Morag; during the final battle, Thanos briefly pulls the Power Stone free to punch Captain Marvel away before Tony Stark claims all six stones.',
        depiction: 'on-screen',
      },
    ],
    timeline: [
      {
        id: 'power-ancient',
        era: 'Ancient Era',
        location: 'Cosmic Frontier → Temple Vault, Morag',
        holder: 'Eson the Searcher → Sealed inside the Orb',
        containerState: 'The Orb (sealed sphere)',
        summary:
          'Shown in The Collector’s hologram being wielded by a Celestial before its containment on Morag.',
        movieId: 'guardians-of-the-galaxy-2014',
        depiction: 'on-screen',
      },
      {
        id: 'power-2014',
        era: '2014',
        location: 'Morag → Knowhere → Xandar',
        holder: 'Peter Quill → Ronan → Guardians → Nova Corps',
        containerState: 'The Orb → Ronan’s Hammer → Nova Corps Vault',
        summary:
          'The Guardians reclaim the Power Stone from Ronan during the Battle of Xandar and entrust it to Nova Prime.',
        movieId: 'guardians-of-the-galaxy-2014',
        depiction: 'on-screen',
      },
      {
        id: 'power-2018-xandar',
        era: '2018 (Off-Screen Prior to Infinity War)',
        location: 'Xandar → Statesman → The Garden',
        holder: 'Nova Corps → Thanos',
        containerState: 'Raw Power Stone in Gauntlet Index Slot',
        summary:
          'Off-screen event: Thanos decimates Xandar to claim the Power Stone first, prior to attacking the Asgardian refugee ship.',
        movieId: 'avengers-infinity-war-2018',
        depiction: 'off-screen',
      },
      {
        id: 'power-2023',
        era: '2023 (via 2014 Branch)',
        location: 'Alternate 2014 Morag → 2023 Avengers Compound → Returned',
        holder: 'James Rhodes & Nebula → Returned to 2014',
        containerState: 'Alternate Orb retrieved & returned',
        summary:
          'Recovered on Morag during the Time Heist, used in the 2023 Blip reversal, and returned by Steve Rogers.',
        movieId: 'avengers-endgame-2019',
        depiction: 'on-screen',
      },
    ],
    mcuCanonNote:
      'Thanos’s assault on Xandar to claim the Power Stone occurs strictly off-screen between Guardians of the Galaxy (2014) and Avengers: Infinity War (2018).',
  },
  {
    id: 'time',
    name: 'Time Stone',
    aspect: 'Time',
    colorName: 'Green',
    hex: '#22C55E',
    secondaryHex: '#15803D',
    emissiveHex: '#16A34A',
    container: 'Eye of Agamotto',
    powers: [
      'Reverses, accelerates, pauses, and isolates local temporal flow',
      'Constructs inescapable closed time loops across dimensions',
      'Peers forward through millions of branching possible futures',
    ],
    powerSummary:
      'Commands the flow of time—capable of reversing destruction, creating closed time loops, and scanning millions of possible futures.',
    discovery:
      'Bound inside the Eye of Agamotto by Agamotto, Earth’s first Sorcerer Supreme, and guarded for centuries at Kamar-Taj.',
    primaryLocation: 'Kamar-Taj → New York Sanctum → Titan',
    history:
      'Safeguarded by the Masters of the Mystic Arts in Nepal, the Time Stone rested inside the Eye of Agamotto until Stephen Strange mastered its incantations to restore the destroyed Hong Kong Sanctum and trap Dormammu in an endless time loop. In 2018, after Ebony Maw abducted Strange toward Titan, Strange used the stone to examine 14,000,605 possible outcomes of the coming conflict—seeing only one path to victory—and ultimately surrendered the Time Stone to Thanos to spare Tony Stark’s life.',
    gauntletSlotOrder: 5,
    gauntletSlotName: 'Thumb Mount',
    connectedCharacterIds: [
      'doctor-strange',
      'iron-man',
      'spider-man',
      'star-lord',
      'thanos',
      'hulk',
    ],
    movieConnections: [
      {
        movieId: 'doctor-strange-2016',
        roleLabel: 'Eye of Agamotto & Dormammu Time Loop',
        connectionReason:
          'Stephen Strange unlocks the Eye of Agamotto at Kamar-Taj, reverses Kaecilius’s destruction of Hong Kong, and traps Dormammu in an infinite time loop.',
        depiction: 'on-screen',
      },
      {
        movieId: 'avengers-infinity-war-2018',
        roleLabel: '14,000,605 Futures & Surrender on Titan',
        connectionReason:
          'Strange hides the Time Stone inside a star-like illusion on Titan, scans 14,000,605 outcomes, and surrenders the stone to Thanos to keep Tony Stark alive.',
        depiction: 'on-screen',
      },
      {
        movieId: 'avengers-endgame-2019',
        roleLabel: '2012 New York Sanctum Rooftop',
        connectionReason:
          'Bruce Banner persuades the Ancient One to entrust him with the alternate 2012 Time Stone after explaining Strange’s deliberate surrender; Steve Rogers returns it to that exact instant.',
        depiction: 'on-screen',
      },
    ],
    timeline: [
      {
        id: 'time-kamar-taj',
        era: 'Centuries Prior – 2016',
        location: 'Kamar-Taj, Nepal → New York Sanctum',
        holder: 'Masters of the Mystic Arts → Doctor Strange',
        containerState: 'Eye of Agamotto (sealed pendant)',
        summary:
          'Guarded by successive Sorcerers Supreme until Stephen Strange uses it to save Hong Kong and bargain with Dormammu.',
        movieId: 'doctor-strange-2016',
        depiction: 'on-screen',
      },
      {
        id: 'time-2018-titan',
        era: '2018',
        location: 'Titan → Wakanda → The Garden',
        holder: 'Doctor Strange → Thanos',
        containerState: 'Revealed from Eye / illusion → Gauntlet Thumb',
        summary:
          'Strange surrenders the Time Stone on Titan to spare Tony Stark; Thanos uses it in Wakanda to rewind Vision’s destruction, executes the Snap, and later destroys the stone.',
        movieId: 'avengers-infinity-war-2018',
        depiction: 'on-screen',
      },
      {
        id: 'time-2023',
        era: '2023 (via 2012 Branch)',
        location: 'Alternate 2012 New York Sanctum → 2023 Compound → Returned',
        holder: 'Ancient One → Bruce Banner → Returned to 2012',
        containerState: 'Alternate Eye of Agamotto opened & stone returned',
        summary:
          'Loaned by the Ancient One on the promise it be returned to the exact moment it was taken so no dark branch forms.',
        movieId: 'avengers-endgame-2019',
        depiction: 'on-screen',
      },
    ],
    mcuCanonNote:
      'In the MCU, the Eye of Agamotto is a mystical containment relic built around the Time Stone (in comics, the Eye is a separate magical artifact).',
  },
  {
    id: 'soul',
    name: 'Soul Stone',
    aspect: 'Soul',
    colorName: 'Orange',
    hex: '#F97316',
    secondaryHex: '#9A3412',
    emissiveHex: '#EA580C',
    container: 'Hidden on Vormir (No Physical Vessel)',
    powers: [
      'Bound to the spiritual essence of all living beings',
      'Holds a singular wisdom demanding sacrifice from any seeker',
      'Enables the Gauntlet to act across every living soul in the universe',
    ],
    powerSummary:
      'Connected to the essence of life, death, and living souls; uniquely protected by an irreversible trial demanding the sacrifice of someone the seeker truly loves.',
    discovery:
      'Remained hidden on the desolate planet Vormir for ages, watched over by the Stonekeeper (Johann Schmidt / Red Skull) after the Tesseract transported him there in 1945.',
    primaryLocation: 'Vormir (Altar of the Soul Stone)',
    acquisitionCondition:
      '“A soul for a soul.” To claim the Soul Stone, the seeker must willingly sacrifice someone they truly love.',
    history:
      'Among all six stones, the Soul Stone remained concealed the longest. Gamora located a map to Vormir while serving Thanos and burned it so he would never claim it. In 2018, Thanos forced Gamora to reveal Vormir’s location by torturing Nebula; at the precipice, the Red Skull revealed the stone’s demand, and Thanos sacrificed Gamora to awaken with the amber stone in his hand. Five years later in an alternate 2014 Vormir, Natasha Romanoff sacrificed herself so Clint Barton could retrieve the Soul Stone for the Avengers’ Blip reversal.',
    gauntletSlotOrder: 4,
    gauntletSlotName: 'Pinky Knuckle',
    connectedCharacterIds: ['thanos', 'black-widow', 'hawkeye', 'captain-america'],
    movieConnections: [
      {
        movieId: 'avengers-infinity-war-2018',
        roleLabel: 'Vormir & The Sacrifice of Gamora',
        connectionReason:
          'Thanos brings Gamora to Vormir, where the Stonekeeper (Red Skull) explains the exchange of “a soul for a soul”; Thanos sacrifices Gamora to obtain the Soul Stone.',
        depiction: 'on-screen',
      },
      {
        movieId: 'avengers-endgame-2019',
        roleLabel: 'Alternate 2014 Vormir & Natasha Romanoff’s Sacrifice',
        connectionReason:
          'Natasha Romanoff sacrifices herself on alternate 2014 Vormir so Clint Barton can claim the Soul Stone; Steve Rogers later travels back to return the stone to Vormir.',
        depiction: 'on-screen',
      },
    ],
    timeline: [
      {
        id: 'soul-vormir-guard',
        era: '1945 – 2018',
        location: 'Vormir',
        holder: 'Unclaimed (Guarded by Stonekeeper / Red Skull)',
        containerState: 'Hidden beyond the Vormir cliff trial',
        summary:
          'After the Tesseract casts Johann Schmidt into space in 1945, he is cursed to guide seekers toward a treasure he himself cannot possess.',
        movieId: 'avengers-infinity-war-2018',
        depiction: 'on-screen',
      },
      {
        id: 'soul-2018',
        era: '2018',
        location: 'Vormir → Titan → Wakanda → The Garden',
        holder: 'Thanos',
        containerState: 'Raw Soul Stone in Gauntlet Pinky Slot',
        summary:
          'Thanos fulfills the sacrifice condition with Gamora, claims the Soul Stone, executes the Snap, and later destroys the stone on The Garden.',
        movieId: 'avengers-infinity-war-2018',
        depiction: 'on-screen',
      },
      {
        id: 'soul-2023',
        era: '2023 (via 2014 Branch)',
        location: 'Alternate 2014 Vormir → 2023 Compound → Returned to Vormir',
        holder: 'Clint Barton (via Natasha Romanoff’s sacrifice) → Returned',
        containerState: 'Alternate Soul Stone retrieved & returned',
        summary:
          'Natasha Romanoff gives her life so Clint Barton can return with the Soul Stone; Steve Rogers returns the stone to Vormir after the battle.',
        movieId: 'avengers-endgame-2019',
        depiction: 'on-screen',
      },
    ],
    mcuCanonNote:
      'In MCU canon, the Red Skull’s role as Stonekeeper on Vormir links the 1945 Tesseract incident directly to the Soul Stone’s trial.',
  },
];

export const INFINITY_STONE_BY_ID: Record<InfinityStoneId, InfinityStoneData> =
  INFINITY_STONES.reduce(
    (acc, stone) => {
      acc[stone.id] = stone;
      return acc;
    },
    {} as Record<InfinityStoneId, InfinityStoneData>,
  );

/**
 * Exact MCU acquisition sequence for Thanos's quest across the cosmos.
 * Carefully distinguishes the off-screen fall of Xandar from on-screen Infinity War events.
 */
export const THANOS_QUEST_STEPS: ThanosQuestStep[] = [
  {
    stepNumber: 1,
    stoneId: 'power',
    locationName: 'Xandar',
    sectorLabel: 'Andromeda Galaxy · Nova Empire Capital',
    movieId: 'guardians-of-the-galaxy-2014',
    movieContextLabel: 'Between Guardians of the Galaxy (2014) & Avengers: Infinity War (2018)',
    depiction: 'off-screen',
    depictionLabel: 'Off-Screen Event (Confirmed in Dialogue)',
    previousHolder: 'Nova Corps Vault',
    containerTransition: 'Extracted from Nova Corps containment → Gauntlet Index Knuckle',
    headline: 'Power Stone Claimed on Xandar',
    narrative:
      'One week before intercepting the Asgardian vessel, Thanos assaults Xandar and breaches the Nova Corps vault to seize the Power Stone. This assault is not depicted on-screen; Thor confirms Xandar’s decimation to the Guardians of the Galaxy in Avengers: Infinity War.',
    emotionalTone: 'ominous',
    gauntletSlotName: 'Index Knuckle (1/6)',
    mapPosition: [-6.4, 1.5, -2.6],
    planetAccentHex: '#A855F7',
    planetSecondaryHex: '#38BDF8',
  },
  {
    stepNumber: 2,
    stoneId: 'space',
    locationName: 'Asgardian Refugee Ship (Statesman)',
    sectorLabel: 'Deep Space · En Route to Earth',
    movieId: 'avengers-infinity-war-2018',
    movieContextLabel: 'Avengers: Infinity War (2018) — Opening Sequence',
    depiction: 'on-screen',
    depictionLabel: 'On-Screen Event',
    previousHolder: 'Loki (Tesseract)',
    containerTransition: 'Tesseract shattered by hand → Space Stone revealed',
    headline: 'The Tesseract Shatters Aboard the Statesman',
    narrative:
      'Thanos boards the fleeing Asgardian ship with the Black Order and forces Loki’s hand by threatening Thor. Loki conjures the Tesseract; Thanos crushes the blue cube in his bare palm, exposing the Space Stone and seating it beside Power.',
    emotionalTone: 'confrontation',
    gauntletSlotName: 'Middle Knuckle (2/6)',
    mapPosition: [-3.9, 2.2, -0.4],
    planetAccentHex: '#38BDF8',
    planetSecondaryHex: '#E2B76E',
  },
  {
    stepNumber: 3,
    stoneId: 'reality',
    locationName: 'Knowhere',
    sectorLabel: 'Severed Celestial Head · Mining Outpost',
    movieId: 'avengers-infinity-war-2018',
    movieContextLabel: 'Avengers: Infinity War (2018) — Knowhere Ambush',
    depiction: 'on-screen',
    depictionLabel: 'On-Screen Event',
    previousHolder: 'Taneleer Tivan (The Collector)',
    containerTransition: 'Fluid Aether condensed into solid Reality Stone',
    headline: 'Illusion and Ruin on Knowhere',
    narrative:
      'Arriving ahead of the Guardians, Thanos raids The Collector’s museum and condenses the fluid Aether into the solid crimson Reality Stone. He projects a calm illusion of Knowhere to draw Gamora into the open before shattering the mirage and departing with her.',
    emotionalTone: 'illusion',
    gauntletSlotName: 'Ring Knuckle (3/6)',
    mapPosition: [-1.1, -1.5, -2.2],
    planetAccentHex: '#EF4444',
    planetSecondaryHex: '#F59E0B',
  },
  {
    stepNumber: 4,
    stoneId: 'soul',
    locationName: 'Vormir',
    sectorLabel: 'Center of Celestial Existence · Desolate Cliff',
    movieId: 'avengers-infinity-war-2018',
    movieContextLabel: 'Avengers: Infinity War (2018) — The Trial of Vormir',
    depiction: 'on-screen',
    depictionLabel: 'On-Screen Event',
    previousHolder: 'Unclaimed · Guarded by the Stonekeeper (Red Skull)',
    containerTransition: 'Condition fulfilled (“a soul for a soul”) → Soul Stone manifested',
    headline: 'The Tragic Price of Vormir',
    narrative:
      'After forcing Gamora to reveal Vormir’s location, Thanos ascends the windswept peak where the Red Skull delivers the stone’s immutable verdict: to claim the Soul Stone, one must lose that which they love. In devastating silence, Thanos sacrifices Gamora and awakens in shallow mist with the amber stone.',
    emotionalTone: 'solemn',
    gauntletSlotName: 'Pinky Knuckle (4/6)',
    mapPosition: [1.9, 2.0, -3.1],
    planetAccentHex: '#F97316',
    planetSecondaryHex: '#7C2D12',
  },
  {
    stepNumber: 5,
    stoneId: 'time',
    locationName: 'Titan',
    sectorLabel: 'Ruined Homeworld of Thanos',
    movieId: 'avengers-infinity-war-2018',
    movieContextLabel: 'Avengers: Infinity War (2018) — Battle of Titan',
    depiction: 'on-screen',
    depictionLabel: 'On-Screen Event',
    previousHolder: 'Doctor Stephen Strange (Eye of Agamotto)',
    containerTransition: 'Eye of Agamotto revealed empty → Hidden Time Stone surrendered',
    headline: 'Strange Surrenders Time to Spare Stark',
    narrative:
      'Having viewed 14,000,605 futures, Doctor Strange conceals the Time Stone away from the Eye of Agamotto during the desperate battle on Titan. When Thanos overpowers Tony Stark and prepares to kill him, Strange draws the emerald stone from thin air and surrenders it to preserve the single path forward.',
    emotionalTone: 'strategic',
    gauntletSlotName: 'Thumb Mount (5/6)',
    mapPosition: [4.5, -1.1, -1.0],
    planetAccentHex: '#22C55E',
    planetSecondaryHex: '#D97706',
  },
  {
    stepNumber: 6,
    stoneId: 'mind',
    locationName: 'Wakanda (Earth)',
    sectorLabel: 'Earth-199999 · Golden City Border',
    movieId: 'avengers-infinity-war-2018',
    movieContextLabel: 'Avengers: Infinity War (2018) — Battle of Wakanda',
    depiction: 'on-screen',
    depictionLabel: 'On-Screen Event',
    previousHolder: 'Vision',
    containerTransition: 'Wanda destroys stone → Time Stone rewinds → Torn from Vision',
    headline: 'The Sixth Stone and the Snap',
    narrative:
      'In the forests of Wakanda, Wanda Maximoff makes the heartbreaking choice to destroy the Mind Stone inside Vision just as Thanos arrives. Wielding the Time Stone, Thanos reverses the moment, restores Vision only to tear the yellow stone from his brow, and seats the sixth stone into the center of the Gauntlet.',
    emotionalTone: 'climactic',
    gauntletSlotName: 'Center Back-of-Hand Crest (6/6)',
    mapPosition: [6.7, 1.2, 0.8],
    planetAccentHex: '#FACC15',
    planetSecondaryHex: '#38BDF8',
  },
];

/**
 * Endgame & Time Heist Continuity Chapter — explicitly separating
 * Prime Earth-199999 from branched alternate timelines.
 */
export const ENDGAME_TIMELINE_CHAPTERS: EndgameTimelineChapter[] = [
  {
    id: 'garden-destruction',
    eraLabel: '2018 · Weeks After the Snap',
    timelineTrack: 'prime-earth-199999',
    timelineTrackLabel: 'Prime MCU Timeline (Earth-199999)',
    title: 'Thanos Destroys the Prime Stones on The Garden',
    summary:
      'After retreating to Planet 0259-S (“The Garden”), Thanos uses the Infinity Stones to destroy the stones themselves, reducing them to atoms so they can never be used to undo the Snap—nearly killing himself in the process. When the surviving Avengers track the cosmic surge and confront him, the Gauntlet is empty and charred.',
    continuityClarification:
      'The original six stones native to Prime Earth-199999 are permanently reduced to atomic remnants. They are never rebuilt or restored.',
    movieId: 'avengers-endgame-2019',
  },
  {
    id: 'branching-rules',
    eraLabel: '2023 · Quantum Realm Theory',
    timelineTrack: 'alternate-branch',
    timelineTrackLabel: 'MCU Time-Travel Mechanics (Branched Realities)',
    title: 'Why the Time Heist Does Not Undo the Past',
    summary:
      'As Bruce Banner explains—and the Ancient One later visualizes with golden temporal streams—traveling into the past via the Quantum Realm cannot alter your own present. Changing the past creates a separate branched timeline. Removing an Infinity Stone leaves that branch defenseless unless the stone is returned to the exact instant it was borrowed.',
    continuityClarification:
      'Borrowing stones from 1970, 2012, 2013, and 2014 did not erase Thanos’s 2018 Snap from history; it brought alternate-timeline stones forward to 2023 to bring everyone back five years later.',
    movieId: 'avengers-endgame-2019',
  },
  {
    id: 'blip-and-stark-snap',
    eraLabel: '2023 · Avengers Compound',
    timelineTrack: 'prime-earth-199999',
    timelineTrackLabel: 'Prime MCU Timeline (2023)',
    title: 'The Nano Gauntlet, The Blip, and Tony Stark’s Sacrifice',
    summary:
      'Tony Stark, Bruce Banner, and Rocket forge an iron Nano Gauntlet to house the six borrowed stones. Bruce Banner endures its gamma surge to restore everyone vanished in 2018. Moments later, an alternate-2014 Thanos follows Nebula’s temporal coordinates into 2023, triggering the Battle of Earth—ended only when Tony Stark transfers all six stones onto his Mark LXXXV armor and snaps Thanos’s army away.',
    continuityClarification:
      'The Thanos defeated in Endgame’s climax is an alternate 2014 variant—the Prime Thanos had already been executed by Thor on The Garden in 2018.',
    movieId: 'avengers-endgame-2019',
  },
  {
    id: 'rogers-return-mission',
    eraLabel: '2023 · Quantum Return Mission',
    timelineTrack: 'alternate-branch',
    timelineTrackLabel: 'Timeline Restoration Mission',
    title: 'Captain America Returns Every Borrowed Stone',
    summary:
      'Carrying a containment case holding all six stones alongside Mjölnir, Steve Rogers steps onto Bruce Banner’s Quantum Tunnel platform to place each stone back at the exact moment it was taken—clipping the stone-deprived branches created by the Time Heist.',
    continuityClarification:
      'Returning the borrowed stones fulfills Banner’s vow to the Ancient One, while Prime Earth-199999 continues forward without intact Infinity Stones.',
    movieId: 'avengers-endgame-2019',
  },
];

export const TIME_HEIST_MISSIONS: TimeHeistMission[] = [
  {
    id: 'heist-2012-ny',
    targetYear: '2012',
    targetLocation: 'Alternate New York City (Battle of New York)',
    teamLabel: 'Bruce Banner · Steve Rogers · Tony Stark · Scott Lang',
    characterIds: ['hulk', 'captain-america', 'iron-man', 'ant-man'],
    stonesTargeted: ['time', 'mind', 'space'],
    outcomeSummary:
      'Banner convinces the Ancient One to loan the Time Stone; Steve Rogers secures Loki’s Scepter (Mind Stone) from HYDRA’s STRIKE team; an accidental mishap lets alternate 2012 Loki escape with the Tesseract, forcing an unplanned jump to 1970.',
    branchNote:
      'Alternate Loki’s escape with the Space Stone creates a separate branched timeline.',
    movieId: 'avengers-endgame-2019',
  },
  {
    id: 'heist-1970-lehigh',
    targetYear: '1970',
    targetLocation: 'Alternate Camp Lehigh, New Jersey (S.H.I.E.L.D. Bunker)',
    teamLabel: 'Tony Stark · Steve Rogers',
    characterIds: ['iron-man', 'captain-america'],
    stonesTargeted: ['space'],
    outcomeSummary:
      'Using their remaining Pym Particles, Tony Stark retrieves the alternate 1970 Tesseract while sharing a final unguarded conversation with Howard Stark, and Steve Rogers obtains additional Pym Particles from Hank Pym’s lab.',
    branchNote:
      'Steve Rogers returns the 1970 Space Stone to Camp Lehigh at the end of Endgame.',
    movieId: 'avengers-endgame-2019',
  },
  {
    id: 'heist-2013-asgard',
    targetYear: '2013',
    targetLocation: 'Alternate Asgard (During The Dark World)',
    teamLabel: 'Thor · Rocket',
    characterIds: ['thor'],
    stonesTargeted: ['reality'],
    outcomeSummary:
      'Rocket extracts the fluid Aether (Reality Stone) from alternate 2013 Jane Foster while Thor speaks with his mother Frigga and summons alternate-2013 Mjölnir, proving himself still worthy.',
    branchNote:
      'Both the Reality Stone and Mjölnir are carried back by Steve Rogers to preserve 2013 Asgard.',
    movieId: 'avengers-endgame-2019',
  },
  {
    id: 'heist-2014-morag-vormir',
    targetYear: '2014',
    targetLocation: 'Alternate Morag & Vormir',
    teamLabel: 'James Rhodes · Nebula · Natasha Romanoff · Clint Barton',
    characterIds: ['black-widow', 'hawkeye'],
    stonesTargeted: ['power', 'soul'],
    outcomeSummary:
      'Rhodes and Nebula retrieve the Orb (Power Stone) on Morag—though Nebula’s linked memory alerts alternate-2014 Thanos. On Vormir, Natasha Romanoff sacrifices herself so Clint Barton can bring the Soul Stone home.',
    branchNote:
      'Natasha’s sacrifice for the Soul Stone is irreversible; Bruce Banner confirms he tried to bring her back during his Snap and could not.',
    movieId: 'avengers-endgame-2019',
  },
];
