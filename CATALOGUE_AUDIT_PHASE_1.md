# MARVELVERSE Catalogue Audit — Phase 1

Audit date: 11 December 2026  
Branch: `fix/catalogue-chronology-audit` (PR #23)  
Production: unchanged; this audit is preview-only.

## Current catalogue inventory

| Collection | Records |
|---|---:|
| Feature films / TV films | 91 |
| Television series | 59 |
| Character profiles | 69 |
| Universe / continuity groupings | 6 |
| Movie artwork manifest entries | 91 |
| Character artwork manifest entries | 69 |

These are website record counts, not claims that every Marvel screen adaptation or every Marvel character has been catalogued.

## Phase 1 additions

### Films added (8)
The eight-film Marvel Animated Features collection was absent. Added all eight releases with verified U.S. release dates and runtimes, marked as separate animated continuity, and kept them out of MCU chronology:

- Ultimate Avengers: The Movie (2006)
- Ultimate Avengers 2: Rise of the Panther (2006)
- The Invincible Iron Man (2007)
- Doctor Strange: The Sorcerer Supreme (2007)
- Next Avengers: Heroes of Tomorrow (2008)
- Hulk Vs. (2009)
- Planet Hulk (2010)
- Thor: Tales of Asgard (2011)

Their posters/backdrops are explicitly marked pending verified licensed artwork. No unrelated poster or portrait is reused.

### Series added (28)
Added missing live-action and animated series across MCU-adjacent/legacy, X-Men, Spider-Man, and standalone animated continuities. This includes Agents of S.H.I.E.L.D., Inhumans, Runaways, Cloak & Dagger, Helstrom, Legion, The Gifted, Blade: The Series, The Amazing Spider-Man (1977), The Incredible Hulk (1977), X-Men: The Animated Series, Spider-Man: The Animated Series, The Spectacular Spider-Man, Wolverine and the X-Men, The Avengers: Earth's Mightiest Heroes, Ultimate Spider-Man, and other classic/animated titles.

Where continuity status is disputed or distinct, the series is explicitly kept outside the linear MCU chronology. These additions do not assert that every pre-Disney+ Marvel TV production is MCU canon.

### Character profiles added (20)
Added principal profiles for key characters from the newly catalogued series: Daisy Johnson, Phil Coulson, Melinda May, Leo Fitz, Jemma Simmons, Black Bolt, Medusa, Nico Minoru, Karolina Dean, Alex Wilder, Tandy Bowen, Tyrone Johnson, David Haller, Lauren Strucker, Andy Strucker, Lunella Lafayette, Devil Dinosaur, Hiro Hamada, Baymax, and M.O.D.O.K.

Character artwork remains marked pending where a verified, attributed portrait has not been selected.

## Validation performed

- All 91 films have a movie-artwork manifest record.
- All 69 character profiles have a character-artwork manifest record.
- All movie, series, character, and universe cross-references were checked for missing IDs.
- New series-to-character links resolve.
- New animated feature films use date-only ISO release dates and do not enter the linear MCU chronology.
- Regression coverage was added for the eight Marvel Animated Features, 28 series additions, and 20 character additions.
- Existing MCU chronology checks remain in place.

## Known remaining scope gaps — not represented as a complete catalogue

This is a bounded first-pass catalogue, not an exhaustive inventory of every Marvel screen production ever made. Further candidates requiring separate verification and inclusion decisions include:

- Other animated feature films outside the eight-film Marvel Animated Features collection (for example Iron Man: Rise of Technovore, Iron Man & Hulk: Heroes United, Avengers Confidential: Black Widow & Punisher, Iron Man & Captain America: Heroes United, Hulk: Where Monsters Dwell, and Marvel Rising features).
- Additional animated television series and specials, including Avengers Assemble, Hulk and the Agents of S.M.A.S.H., and Spidey and His Amazing Friends.
- Additional legacy live-action adaptations, television films, serials, web series, shorts, and one-shots.
- A much broader supporting-character inventory across each film and series.

The character catalogue is intentionally a curated profile set. A defensible global “number of missing Marvel characters” cannot be calculated until the project defines a character inclusion threshold (for example principal cast only vs. every credited character, variants, cameos, and one-off antagonists).

## Inclusion rules for the next audit pass

1. Separate released feature films, TV films, series, specials, shorts, and web series rather than mixing them.
2. Record continuity explicitly; never infer MCU canon solely from Marvel ownership or a character cameo.
3. Distinguish released titles from announced, delayed, cancelled, and unproduced projects.
4. Add only metadata that can be supported by a source; use null/pending fields instead of invented dates, runtimes, cast, or artwork.
5. Treat character completeness as a defined scope, not a raw guess.

## Sources used for this pass

- Disney+ official Marvel movie and viewing-order guide: https://www.disneyplus.com/explore/articles/marvel-movies-in-order
- Marvel Animated Features release dates, runtimes, and collection scope: https://en.wikipedia.org/wiki/Marvel_Animated_Features
- Marvel television series reference inventory: https://en.wikipedia.org/wiki/List_of_television_series_based_on_Marvel_Comics_publications
- Marvel Animation production library: https://en.wikipedia.org/wiki/Marvel_Animation

The Disney+ guide is used for current Marvel Studios viewing-order context. Secondary reference lists are used to discover legacy and animated candidates; disputed metadata and continuity are labelled for follow-up rather than treated as studio-confirmed canon.
