import assert from 'node:assert/strict';
import { CHARACTERS, MOVIES, SERIES } from '../src/data';
import { POST_CREDIT_SCENES, resolvePostCreditScenes } from '../src/data/postCreditScenes';

const movieIds = new Set(MOVIES.map((item) => item.id));
const seriesIds = new Set(SERIES.map((item) => item.id));
const characterIds = new Set(CHARACTERS.map((item) => item.id));
const sceneIds = POST_CREDIT_SCENES.map((item) => item.id);

assert.equal(new Set(sceneIds).size, sceneIds.length, 'credit scene IDs must be unique');
for (const scene of POST_CREDIT_SCENES) {
  assert.ok(Boolean(scene.movieId) !== Boolean(scene.seriesId), `Scene ${scene.id} must reference exactly one movie or series`);
  if (scene.movieId) assert.ok(movieIds.has(scene.movieId), `Scene ${scene.id} references missing movie ${scene.movieId}`);
  if (scene.seriesId) assert.ok(seriesIds.has(scene.seriesId), `Scene ${scene.id} references missing series ${scene.seriesId}`);
  for (const characterId of scene.characterIds) {
    assert.ok(characterIds.has(characterId), `Scene ${scene.id} references missing character ${characterId}`);
  }
  assert.ok(scene.sourceUrl.startsWith('https://'), `Scene ${scene.id} must have a secure source link`);
  assert.ok(scene.spoilerFreeHook.length > 0 && scene.whatHappens.length > 0 && scene.storyConnection.length > 0);
}
const resolved = resolvePostCreditScenes(MOVIES, SERIES, CHARACTERS);
assert.equal(resolved.length, POST_CREDIT_SCENES.length, 'every indexed scene should resolve to a catalogue title');
assert.ok(resolved.every((scene) => scene.title && scene.continuityCategory));
assert.ok(resolved.some((scene) => scene.seriesId), 'series credit scenes should be represented');
assert.ok(resolved.some((scene) => scene.position === 'mid-credits'));
assert.ok(resolved.some((scene) => scene.position === 'post-credits'));

console.log(`Post-credit scene checks passed: ${resolved.length} scenes, ${new Set(resolved.map((scene) => scene.title)).size} titles, ${new Set(resolved.map((scene) => scene.continuityCategory)).size} continuities.`);
