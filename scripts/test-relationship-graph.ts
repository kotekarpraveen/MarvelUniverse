import assert from 'node:assert/strict';
import {
  findShortestRelationshipPath,
  getRelationshipNeighborhood,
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

const movieNeighborhood = getRelationshipNeighborhood(edges, 'iron-man', 2, (id) => types[id], 'movie');
assert.ok(movieNeighborhood.ids.has('avengers'));
assert.ok(!movieNeighborhood.ids.has('doctor-strange'));

console.log('Relationship graph algorithm checks passed (11 assertions).');
