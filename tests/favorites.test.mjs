import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createFavoritesStore, FAVORITES_STORAGE_KEY, LEGACY_FAVORITES_STORAGE_KEY } from '../src/state/favorites.ts';
import { locationRoute, locationFromParams } from '../src/services/locationRoute.ts';
import { legacyLocations } from '../src/data/legacyLocations.ts';
import { dhaka, paris, tokyo, memory } from './fixtures/weather.mjs';
test('add, remove, duplicate prevention, ordered persistence and restart retain metadata only', async () => {
 const storage=memory(); const store=createFavoritesStore(storage); store.addFavorite(dhaka); assert.equal(store.getSnapshot().status,'loading'); await store.load();
 store.addFavorite(dhaka); store.addFavorite(dhaka); store.addFavorite(paris); store.removeFavorite(dhaka); store.addFavorite(dhaka); store.addFavorite({...tokyo,latitude:999});
 assert.deepEqual(store.getSnapshot().locations.map(v=>v.id),[paris.id,dhaka.id]); await store.flush();
 const restarted=createFavoritesStore(storage); await restarted.load(); assert.equal(restarted.isFavorite(dhaka.id),true); assert.equal(restarted.getSnapshot().locations[1].latitude,dhaka.latitude);
 assert.equal(JSON.stringify(storage.values.get(FAVORITES_STORAGE_KEY)).includes('temperature'),false);
 restarted.toggleFavorite(dhaka); restarted.removeFavorite(paris); await restarted.flush(); assert.deepEqual(restarted.getSnapshot().locations,[]);
});
test('all existing known mock IDs migrate to real IDs in saved order; unknown IDs and original v1 are preserved', async () => {
 const original=JSON.stringify(['paris','unresolved','dhaka','paris','tokyo']); const storage=memory({[LEGACY_FAVORITES_STORAGE_KEY]:original}); const store=createFavoritesStore(storage); await store.load(); await store.flush();
 assert.deepEqual(store.getSnapshot().locations.map(v=>v.id),[paris.id,dhaka.id,tokyo.id]); assert.deepEqual(store.getSnapshot().unresolvedLegacyIds,['unresolved']); assert.equal(storage.values.get(LEGACY_FAVORITES_STORAGE_KEY),original);
 assert.equal(legacyLocations.singapore.id,'1880252'); assert.equal(Object.keys(legacyLocations).length,22); assert.equal(new Set(Object.values(legacyLocations).map(v=>v.id)).size,22);
 const restarted=createFavoritesStore(storage); await restarted.load(); assert.deepEqual(restarted.getSnapshot().unresolvedLegacyIds,['unresolved']);
});
test('rapid heart toggles update subscribers immediately independent of weather and serialize storage writes', async () => {
 const storage=memory(); const store=createFavoritesStore(storage); await store.load(); let notifications=0; store.subscribe(()=>notifications++);
 for(let i=0;i<21;i++) store.toggleFavorite(dhaka); store.addFavorite(paris);
 assert.equal(notifications,22); assert.equal(store.isFavorite(dhaka.id),true); await store.flush();
 assert.deepEqual(JSON.parse(storage.values.get(FAVORITES_STORAGE_KEY)).locations.map(v=>v.id),[dhaka.id,paris.id]);
});
test('corrupt favorites and failed reads never overwrite existing storage; retry is safe', async () => {
 for(const raw of ['{','{}',JSON.stringify({version:2,locations:[{id:'1'}],unresolvedLegacyIds:[]})]) {
  const storage=memory({[FAVORITES_STORAGE_KEY]:raw}); const store=createFavoritesStore(storage); await store.load(); store.addFavorite(dhaka); assert.equal(store.getSnapshot().status,'error'); assert.equal(storage.writes.length,0);
 }
 const storage=memory(); const read=storage.getItem; storage.getItem=async()=>{throw Error('unavailable');}; const store=createFavoritesStore(storage); await store.load(); assert.equal(store.getSnapshot().status,'error'); storage.getItem=read; await store.load(); assert.equal(store.getSnapshot().status,'ready');
});
test('failed saves retain heart state and a retry persists the complete snapshot', async () => {
 const storage=memory(); const store=createFavoritesStore(storage); await store.load(); const save=storage.setItem; storage.setItem=async()=>{throw Error('full');}; store.addFavorite(dhaka); await store.flush(); assert.equal(store.getSnapshot().saveError,true); assert.equal(store.isFavorite(dhaka.id),true);
 storage.setItem=save; store.retrySave(); await store.flush(); assert.equal(store.getSnapshot().saveError,false);
});
test('route metadata survives restart, ID-only links stay distinct, and malformed coordinate parameters are rejected', () => {
 const route=locationRoute(dhaka); assert.deepEqual(locationFromParams(route.params),{...dhaka,admin1:undefined,admin2:undefined,admin3:undefined});
 assert.equal(locationFromParams({id:dhaka.id,name:'Dhaka'}),undefined); assert.equal(locationFromParams({...route.params,latitude:''}),undefined); assert.equal(locationFromParams({...route.params,longitude:'999'}),undefined);
});
