import universesRaw from './universes.json';
import charactersRaw from './characters.json';
import moviesRaw from './movies.json';
import sagasRaw from './sagas.json';
import timelinesRaw from './timelines.json';
import connectionsRaw from './connections.json';
import type {
  Character,
  ConnectionLink,
  Movie,
  Saga,
  TimelineEventItem,
  Universe,
} from '../types/multiverse';

export const UNIVERSES: Universe[] = universesRaw as Universe[];
export const CHARACTERS: Character[] = charactersRaw as Character[];
export const MOVIES: Movie[] = moviesRaw as Movie[];
export const SAGAS: Saga[] = sagasRaw as Saga[];
export const TIMELINE_EVENTS: TimelineEventItem[] = timelinesRaw as TimelineEventItem[];
export const CONNECTIONS: ConnectionLink[] = connectionsRaw as ConnectionLink[];

export const UNIVERSE_BY_ID: Record<string, Universe> = Object.fromEntries(
  UNIVERSES.map((u) => [u.id, u]),
);
export const CHARACTER_BY_ID: Record<string, Character> = Object.fromEntries(
  CHARACTERS.map((c) => [c.id, c]),
);
export const MOVIE_BY_ID: Record<string, Movie> = Object.fromEntries(
  MOVIES.map((m) => [m.id, m]),
);
export const SAGA_BY_ID: Record<string, Saga> = Object.fromEntries(
  SAGAS.map((s) => [s.id, s]),
);

export function getUniverseById(id?: string): Universe | undefined {
  return id ? UNIVERSE_BY_ID[id] : undefined;
}

export function getCharacterById(id?: string): Character | undefined {
  return id ? CHARACTER_BY_ID[id] : undefined;
}

export function getMovieById(id?: string): Movie | undefined {
  return id ? MOVIE_BY_ID[id] : undefined;
}

export function getMoviesByReleaseDate(): Movie[] {
  return [...MOVIES].sort(
    (a, b) => new Date(a.releaseDate).getTime() - new Date(b.releaseDate).getTime(),
  );
}

export function getMoviesByChronology(): Movie[] {
  return [...MOVIES].sort((a, b) => a.chronologyOrder - b.chronologyOrder);
}

export function getCharacterConnections(characterId: string): {
  target: Character;
  relationship: string;
  description: string;
}[] {
  const results: { target: Character; relationship: string; description: string }[] = [];
  for (const link of CONNECTIONS) {
    if (link.sourceType === 'character' && link.targetType === 'character') {
      if (link.sourceId === characterId && CHARACTER_BY_ID[link.targetId]) {
        results.push({
          target: CHARACTER_BY_ID[link.targetId],
          relationship: link.relationship,
          description: link.description,
        });
      } else if (link.targetId === characterId && CHARACTER_BY_ID[link.sourceId]) {
        results.push({
          target: CHARACTER_BY_ID[link.sourceId],
          relationship: link.relationship,
          description: link.description,
        });
      }
    }
  }
  return results;
}

export type SearchCategory = 'all' | 'characters' | 'movies' | 'universes' | 'sagas' | 'events';

export interface SearchResultItem {
  id: string;
  category: Exclude<SearchCategory, 'all'>;
  title: string;
  subtitle: string;
  meta: string;
  routeName: 'character-detail' | 'movie-detail' | 'universe-detail' | 'timelines';
  targetId?: string;
  timelineMode?: 'saga' | 'chronology';
  score: number;
}

export const SEARCH_SUGGESTIONS = [
  'Phase One',
  'Phase Three',
  'Phase Five',
  'Doctor Strange',
  'Iron Man',
  'Black Panther',
  'Spider-Man',
  'Thanos',
  'Deadpool',
  'Earth-10005',
];

export function searchMultiverse(
  rawQuery: string,
  category: SearchCategory = 'all',
): SearchResultItem[] {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return [];

  const results: SearchResultItem[] = [];

  const matchScore = (primary: string, secondary: string): number => {
    const p = primary.toLowerCase();
    const s = secondary.toLowerCase();
    if (p === q) return 100;
    if (p.startsWith(q)) return 85;
    if (p.includes(q)) return 70;
    if (s.includes(q)) return 45;
    return 0;
  };

  if (category === 'all' || category === 'characters') {
    for (const c of CHARACTERS) {
      const score = matchScore(
        `${c.name} ${c.alias}`,
        `${c.role} ${c.summary} ${c.continuityCategory} ${c.storyArcs.join(' ')}`,
      );
      if (score > 0) {
        results.push({
          id: `char-${c.id}`,
          category: 'characters',
          title: c.name,
          subtitle: c.alias,
          meta: `${c.continuityCategory} · ${c.connectedMovieIds.length} films`,
          routeName: 'character-detail',
          targetId: c.id,
          score,
        });
      }
    }
  }

  if (category === 'all' || category === 'movies') {
    for (const m of MOVIES) {
      const score = matchScore(
        m.title,
        `${m.director} ${m.releaseYear} ${m.storySummary} ${m.phaseLabel} ${m.continuityCategory}`,
      );
      if (score > 0) {
        results.push({
          id: `mov-${m.id}`,
          category: 'movies',
          title: m.title,
          subtitle: `${m.releaseYear} · Dir. ${m.director}`,
          meta: `${m.continuityCategory} · ${m.runtimeMinutes ? `${m.runtimeMinutes} min` : 'Runtime unverified'}`,
          routeName: 'movie-detail',
          targetId: m.id,
          score,
        });
      }
    }
  }

  if (category === 'all' || category === 'universes') {
    for (const u of UNIVERSES) {
      const score = matchScore(
        `${u.name} ${u.designation}`,
        `${u.shortTagline} ${u.description} ${u.continuityCategory}`,
      );
      if (score > 0) {
        results.push({
          id: `univ-${u.id}`,
          category: 'universes',
          title: u.name,
          subtitle: u.designation,
          meta: `${u.movieIds.length} connected films`,
          routeName: 'universe-detail',
          targetId: u.id,
          score,
        });
      }
    }
  }

  if (category === 'all' || category === 'sagas') {
    for (const s of SAGAS) {
      const score = matchScore(
        s.name,
        `${s.span} ${s.description} ${s.keyThemes.join(' ')} ${s.continuityCategory}`,
      );
      if (score > 0) {
        results.push({
          id: `saga-${s.id}`,
          category: 'sagas',
          title: s.name,
          subtitle: s.span,
          meta: s.continuityCategory,
          routeName: 'timelines',
          timelineMode: 'saga',
          score,
        });
      }
    }
  }

  if (category === 'all' || category === 'events') {
    for (const e of TIMELINE_EVENTS) {
      const score = matchScore(e.title, `${e.era} ${e.description}`);
      if (score > 0) {
        results.push({
          id: `evt-${e.id}`,
          category: 'events',
          title: e.title,
          subtitle: e.era,
          meta: `Chronology (${e.confidence})`,
          routeName: 'timelines',
          timelineMode: 'chronology',
          score,
        });
      }
    }
  }

  return results.sort((a, b) => b.score - a.score);
}
