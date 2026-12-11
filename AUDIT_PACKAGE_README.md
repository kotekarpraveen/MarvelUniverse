# MARVELVERSE — Independent Audit Package

**Snapshot:** PR #23, branch `fix/catalogue-chronology-audit`  
**Branch commit inspected:** `fa33f0a4197ac68ef1c9212d6413b379be657629`  
**PR:** https://github.com/kotekarpraveen/MarvelUniverse/pull/23  
**Live preview (may still be blocked by automated browsers):** https://marveluniverse-91c28cv92-kotekarpraveens-projects.vercel.app

## Purpose and safety

This package is for independent, read-only review. Do not push commits, edit files, open write requests, or deploy anything. PR #23 is open and unmerged. Production is not part of this audit and must remain untouched.

Please inspect the actual branch files below. Do not infer their contents from the PR description. If you cannot access a file, report that limitation rather than guessing.

## Core data files

- [Movies and TV films — movies.json](https://github.com/kotekarpraveen/MarvelUniverse/blob/fix/catalogue-chronology-audit/src/data/movies.json)
- [Television series — series.json](https://github.com/kotekarpraveen/MarvelUniverse/blob/fix/catalogue-chronology-audit/src/data/series.json)
- [Character profiles — characters.json](https://github.com/kotekarpraveen/MarvelUniverse/blob/fix/catalogue-chronology-audit/src/data/characters.json)
- [Universe / continuity groupings — universes.json](https://github.com/kotekarpraveen/MarvelUniverse/blob/fix/catalogue-chronology-audit/src/data/universes.json)
- [Character / movie connections — connections.json](https://github.com/kotekarpraveen/MarvelUniverse/blob/fix/catalogue-chronology-audit/src/data/connections.json)
- [Phase 1 catalogue audit notes](https://github.com/kotekarpraveen/MarvelUniverse/blob/fix/catalogue-chronology-audit/CATALOGUE_AUDIT_PHASE_1.md)
- [Project scripts and dependencies](https://github.com/kotekarpraveen/MarvelUniverse/blob/fix/catalogue-chronology-audit/package.json)

## Snapshot inventory

The inspected JSON files contain:
- 91 film / TV-film records
- 59 television-series records
- 69 character records
- 6 universe / continuity records

A structural check found all 91 movie releaseDate values formatted as YYYY-MM-DD and matching releaseYear. This is **only a schema consistency check**; it is not independent verification that the dates are factually correct. All 91 movie records have chronology fields, but their in-universe placements still require independent evidence review.

## Required review rules

1. Treat the data files as claims to verify, not as trusted facts.
2. Verify theatrical / original release dates separately from fictional in-universe chronology.
3. Never convert an approximate, disputed, inferred, or unconfirmed story placement into a precise year without strong evidence.
4. Separate MCU canon, legacy continuities, animated continuities, Sony continuities, multiverse variants, and disputed crossovers. Marvel ownership alone does not establish MCU canon.
5. Verify title, format, release status, season count, episode / special classification, runtime, cast / character appearances, and continuity where relevant.
6. Check links and references between IDs. Distinguish a missing link from a factual error.
7. For completeness claims, define the inclusion scope first. Do not claim “all Marvel films / series / characters” without a defensible scope.
8. Prefer official Marvel, Disney, Sony, studio, distributor, and primary production sources. Use reliable secondary references only where primary sources do not publish the fact.
9. Every reported issue must include a source URL and confidence. If no reliable evidence is found, mark it unresolved.
10. Read-only: do not modify the repository or deployment.

## Master audit prompt

You are an independent senior QA engineer, Marvel screen-history researcher, and continuity auditor. Audit the MARVELVERSE PR #23 branch using the files linked in this package. The live preview is supplementary; if it is inaccessible, continue with the repository files and state that UI testing was blocked.

Independently inspect the records, not merely the PR summary. Verify movie titles and theatrical release dates; series titles, format, seasons and release status; character identities, appearances and relationships; universe / continuity assignments; chronology and story-year claims; and consistency of cross-references. Review whether approximate / disputed / unconfirmed values are represented honestly. Identify missing titles only within a clearly defined scope. Do not mistake a schema-valid date for a factually verified date.

For chronology, maintain separate findings for (A) actual release order / dates and (B) in-universe story order. Cite evidence for every proposed correction. Explicitly call out unsupported exact story years and any source that is being used beyond what it establishes.

For code / UI review, inspect relevant source files in the branch and test the app only if you can actually load it. Cover navigation, global search, series browser and filters, character profiles, relationships, movie detail pages, timelines, universe explorer, watchlist, responsive layouts, broken assets / links, console errors and accessibility basics. State exactly what you tested and what you could not test.

Return:
- Executive summary with audit coverage and access limitations.
- Issue register with unique IDs, severity (Critical / High / Medium / Low), confidence, affected file + record ID / component, exact current value or behavior, why it is wrong, expected correction, evidence URLs, and reproducible steps where applicable.
- Movie release-date verification table: inspected count, verified count, incorrect count, unresolved count.
- Separate chronology findings with evidence and confidence.
- Series / special and character completeness findings, with explicit inclusion scope.
- Data integrity / relationship findings.
- UI / functional QA results, clearly distinguishing tested from not tested.
- Prioritized fixes.
- A list of records you did not inspect.

Do not fabricate issue IDs, sources, tests, or coverage. Never claim a complete audit if any records or routes were skipped. If the output is too large, report exact batches and continue in numbered parts.

## Specialist focus suggestions

- Factual reviewer: prioritize all movie release dates, series metadata, character identities and primary-source citations.
- Continuity reviewer: prioritize in-universe chronology, canon boundaries, multiverse variants, legacy / animated continuity and confidence labels.
- QA reviewer: prioritize actual source-code behavior and functional UI tests; do not claim browser tests unless executed.
- Coverage reviewer: identify missing productions only after defining the media types and inclusion period being audited.

## Important interpretation

The app's chronology is a curated interpretation unless a primary source explicitly confirms the placement. Theatrical release date is a separate factual field. A valid ISO date, passing TypeScript build, or resolving ID does not prove Marvel factual accuracy.
