import assert from 'node:assert/strict';
import { CHARACTERS, CONNECTIONS, MOVIES, SERIES, UNIVERSES } from '../src/data';
import {
  findShortestRelationshipPath,
  getRelationshipNeighborhood,
  getCommonRelationshipConnections,
  getRecurringEnsembleGroups,
} from '../src/data/relationshipGraphAlgorithms';

type Edge = { id: string; source: string; target: string };
const edges: Edge[] = [
  { id: 'a-b', source: 'iron-man', target: 'avengers' },
  { id: 'b-c', source: 'avengers', target: 'doctor-strange' },
  { id: 'a-u', source: 'iron-man', target: 'earth-616' },
  { id: 'u-v', source: 'earth-616', target: 'multiverse' },
];

const path = findShortestRelationshipPath(edges, 'iron-man', 'doctor-strange');
assert.deepEqual(path?.map((edge) => edge.id), ['a-b', 'b-c']);
assert.deepEqual(
  findShortestRelationshipPath(edges, 'doctor-strange', 'iron-man')?.map((edge) => edge.id),
  ['b-c', 'a-b'],
);
assert.equal(findShortestRelationshipPath(edges, 'iron-man', 'unreachable'), null);
assert.deepEqual(findShortestRelationshipPath(edges, 'iron-man', 'iron-man'), []);

const types: Record<string, string> = {
  'iron-man': 'character',
  avengers: 'movie',
  'doctor-strange': 'character',
  'earth-616': 'universe',
  multiverse: 'universe',
};
const characterNeighborhood = getRelationshipNeighborhood(
  edges,
  'iron-man',
  2,
  (id) => types[id],
  'character',
);
assert.deepEqual([...characterNeighborhood.ids].sort(), ['avengers', 'doctor-strange', 'earth-616', 'iron-man'].sort());
assert.equal(characterNeighborhood.edges.length, 3);
assert.ok(characterNeighborhood.ids.has('avengers'), 'first-hop movie remains as a bridge to a second-hop character');

const oneHop = getRelationshipNeighborhood(edges, 'iron-man', 1, (id) => types[id], 'all');
assert.deepEqual([...oneHop.ids].sort(), ['avengers', 'earth-616', 'iron-man'].sort());
assert.equal(oneHop.edges.length, 2);
const oneHopCharacters = getRelationshipNeighborhood(edges, 'iron-man', 1, (id) => types[id], 'character');
assert.deepEqual([...oneHopCharacters.ids], ['iron-man']);
assert.equal(oneHopCharacters.edges.length, 0);

assert.deepEqual(
  getCommonRelationshipConnections(edges, 'iron-man', 'doctor-strange'),
  ['avengers'],
  'common connections should return shared immediate neighbors',
);
assert.deepEqual(getCommonRelationshipConnections(edges, 'iron-man', 'iron-man'), []);
assert.deepEqual(getCommonRelationshipConnections(edges, 'iron-man', 'unreachable'), []);

const recurringGroups = getRecurringEnsembleGroups([
  { id: 'film-a', title: 'Film A', kind: 'movie', releaseYear: 2012, universeId: 'earth-616', characterIds: ['iron-man', 'thor', 'hulk', 'black-widow'] },
  { id: 'film-b', title: 'Film B', kind: 'movie', releaseYear: 2015, universeId: 'earth-616', characterIds: ['iron-man', 'thor', 'hulk', 'hawkeye'] },
  { id: 'film-c', title: 'Film C', kind: 'movie', releaseYear: 2018, universeId: 'alternate', characterIds: ['iron-man', 'thor', 'hulk'] },
], 3, 2);
assert.equal(recurringGroups.length, 1, 'recurring groups should be scoped to the same universe');
assert.deepEqual(recurringGroups[0].characterIds, ['hulk', 'iron-man', 'thor']);
assert.deepEqual(recurringGroups[0].sourceIds, ['film-a', 'film-b']);
assert.equal(recurringGroups[0].sourceCount, 2);
assert.deepEqual(getRecurringEnsembleGroups([
  { id: 'film-a', title: 'Film A', kind: 'movie', releaseYear: 2012, universeId: 'earth-616', characterIds: ['iron-man', 'thor'] },
  { id: 'film-b', title: 'Film B', kind: 'movie', releaseYear: 2015, universeId: 'earth-616', characterIds: ['iron-man', 'thor'] },
]), [], 'two-character overlaps should not be classified as an ensemble');

const movieNeighborhood = getRelationshipNeighborhood(edges, 'iron-man', 2, (id) => types[id], 'movie');
assert.ok(movieNeighborhood.ids.has('avengers'));
assert.ok(!movieNeighborhood.ids.has('doctor-strange'));


const entityIds = {
  character: new Set(CHARACTERS.map((item) => item.id)),
  movie: new Set(MOVIES.map((item) => item.id)),
  series: new Set(SERIES.map((item) => item.id)),
  universe: new Set(UNIVERSES.map((item) => item.id)),
};
const assertUniqueIds = (label: string, ids: string[]) => {
  assert.equal(new Set(ids).size, ids.length, `${label} IDs must be unique`);
};
assertUniqueIds('Character', CHARACTERS.map((item) => item.id));
assertUniqueIds('Movie', MOVIES.map((item) => item.id));
assertUniqueIds('Series', SERIES.map((item) => item.id));
assertUniqueIds('Universe', UNIVERSES.map((item) => item.id));

for (const character of CHARACTERS) {
  assert.ok(entityIds.universe.has(character.universeId), `Character ${character.id} references a missing universe`);
  for (const movieId of character.connectedMovieIds) {
    assert.ok(entityIds.movie.has(movieId), `Character ${character.id} references missing movie ${movieId}`);
  }
}
for (const movie of MOVIES) {
  assert.ok(entityIds.universe.has(movie.universeId), `Movie ${movie.id} references a missing universe`);
  for (const characterId of movie.mainCharacterIds) {
    assert.ok(entityIds.character.has(characterId), `Movie ${movie.id} references missing character ${characterId}`);
  }
}
for (const series of SERIES) {
  assert.ok(entityIds.universe.has(series.universeId), `Series ${series.id} references a missing universe`);
  for (const characterId of series.mainCharacterIds) {
    assert.ok(entityIds.character.has(characterId), `Series ${series.id} references missing character ${characterId}`);
  }
  for (const movieId of series.connectedMovieIds) {
    assert.ok(entityIds.movie.has(movieId), `Series ${series.id} references missing movie ${movieId}`);
  }
}
const hasEntity = (type: string, id: string) => {
  if (type === 'character') return entityIds.character.has(id);
  if (type === 'movie') return entityIds.movie.has(id);
  if (type === 'series') return entityIds.series.has(id);
  if (type === 'universe') return entityIds.universe.has(id);
  return false;
};
for (const link of CONNECTIONS) {
  assert.ok(hasEntity(link.sourceType, link.sourceId), `Curated link ${link.id} has a missing source`);
  assert.ok(hasEntity(link.targetType, link.targetId), `Curated link ${link.id} has a missing target`);
}

console.log(`Relationship graph checks passed: algorithms plus ${CHARACTERS.length} characters, ${MOVIES.length} movies, ${SERIES.length} series, ${UNIVERSES.length} universes, and ${CONNECTIONS.length} curated links validated.`);
