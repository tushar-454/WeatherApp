import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createFavoritesStore, parseFavoriteIds, FAVORITES_STORAGE_KEY } from '../src/state/favorites.ts';

const validId = id => ['dhaka', 'paris', 'tokyo'].includes(id);
function memory(raw = null) {
  return { raw, writes: [], async getItem(key) { assert.equal(key, FAVORITES_STORAGE_KEY); return this.raw; }, async setItem(key, value) { assert.equal(key, FAVORITES_STORAGE_KEY); this.writes.push(value); this.raw = value; } };
}
test('malformed storage is safe; valid IDs are deduplicated in insertion order', () => {
  for (const raw of [null, '{', '{}', 'false', '"dhaka"']) assert.deepEqual(parseFavoriteIds(raw), []);
  assert.deepEqual(parseFavoriteIds('["dhaka",null,4,"paris","dhaka",""]'), ['dhaka', 'paris']);
});
test('hydration never writes and ignores unavailable locations', async () => {
  const storage = memory('["paris","missing","dhaka","paris"]');
  const store = createFavoritesStore(storage, validId);
  store.toggleFavorite('tokyo');
  assert.equal(store.getSnapshot().status, 'loading');
  await store.load();
  assert.deepEqual(store.getSnapshot().favoriteIds, ['paris', 'dhaka']);
  assert.deepEqual(storage.writes, []);
});
test('first launch, add, duplicate, remove, re-add, invalid IDs and restart', async () => {
  const storage = memory();
  const store = createFavoritesStore(storage, validId);
  await store.load();
  assert.deepEqual(store.getSnapshot().favoriteIds, []);
  store.addFavorite('dhaka'); store.addFavorite('dhaka'); store.addFavorite('paris');
  store.addFavorite('missing'); store.removeFavorite('missing');
  assert.deepEqual(store.getSnapshot().favoriteIds, ['dhaka', 'paris']);
  store.removeFavorite('dhaka'); store.addFavorite('dhaka');
  assert.deepEqual(store.getSnapshot().favoriteIds, ['paris', 'dhaka']);
  await store.flush();
  const restarted = createFavoritesStore(storage, validId);
  await restarted.load();
  assert.equal(restarted.isFavorite('dhaka'), true);
  restarted.removeFavorite('paris'); restarted.toggleFavorite('dhaka');
  await restarted.flush();
  assert.deepEqual(JSON.parse(storage.raw), []);
});
test('rapid toggles save sequentially and notify all subscribers immediately', async () => {
  const storage = memory();
  storage.setItem = async function (_key, value) { await new Promise(resolve => setTimeout(resolve, 1)); this.raw = value; };
  const store = createFavoritesStore(storage, validId);
  await store.load();
  let notifications = 0;
  const unsubscribe = store.subscribe(() => notifications++);
  for (let i = 0; i < 21; i++) store.toggleFavorite('dhaka');
  store.addFavorite('paris');
  assert.equal(notifications, 22);
  assert.deepEqual(store.getSnapshot().favoriteIds, ['dhaka', 'paris']);
  await store.flush();
  assert.deepEqual(JSON.parse(storage.raw), ['dhaka', 'paris']);
  unsubscribe();
});
test('failed reads block mutations, allow retry, and preserve saved data', async () => {
  const storage = memory('["dhaka"]');
  storage.getItem = async () => { throw Error('unavailable'); };
  const store = createFavoritesStore(storage, validId);
  await store.load(); store.addFavorite('paris');
  assert.equal(store.getSnapshot().status, 'error');
  assert.deepEqual(storage.writes, []);
  storage.getItem = async () => storage.raw;
  await store.load();
  assert.deepEqual(store.getSnapshot().favoriteIds, ['dhaka']);
});
test('failed saves retain UI state and subsequent changes persist the full list', async () => {
  const storage = memory();
  const store = createFavoritesStore(storage, validId);
  await store.load();
  const save = storage.setItem.bind(storage);
  storage.setItem = async () => { throw Error('disk full'); };
  store.addFavorite('dhaka'); await store.flush();
  assert.equal(store.getSnapshot().saveError, true);
  assert.equal(store.isFavorite('dhaka'), true);
  storage.setItem = save;
  store.addFavorite('paris'); await store.flush();
  assert.equal(store.getSnapshot().saveError, false);
  assert.deepEqual(JSON.parse(storage.raw), ['dhaka', 'paris']);
});
