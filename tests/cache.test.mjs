import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createWeatherCache, WEATHER_CACHE_KEY, WEATHER_FRESH_MS } from '../src/services/weatherCache.ts';
import { mapWeatherResponse } from '../src/services/weatherMapper.ts';
import { dhaka, tokyo, forecast, memory, instant, deferred, tick } from './fixtures/weather.mjs';
const weather=mapWeatherResponse(forecast());
test('fresh cache hit, expiration, background refresh and in-flight deduplication', async () => {
 let calls=0, now=instant; const gate=deferred();
 const cache=createWeatherCache(memory(),async()=>{calls++; if(calls>1) await gate.promise; return {...weather,temperature:80+calls};},()=>now);
 const first=cache.ensure(dhaka); assert.equal(cache.ensure(dhaka),first); await first; assert.equal(calls,1); await cache.ensure(dhaka); assert.equal(calls,1);
 now+=WEATHER_FRESH_MS+1; const refresh=cache.ensure(dhaka); await tick(); assert.equal(cache.getSnapshot(dhaka).data.temperature,81); assert.equal(cache.getSnapshot(dhaka).loading,true); assert.equal(cache.ensure(dhaka),refresh);
 gate.resolve(); await refresh; assert.equal(cache.getSnapshot(dhaka).data.temperature,82); await cache.flush();
});
test('startup revalidation can force a fresh cache; persistence restores offline data separately from favorites', async () => {
 const storage=memory(); let calls=0; const cache=createWeatherCache(storage,async()=>{calls++;return weather;},()=>instant); await cache.ensure(dhaka); await cache.refresh([dhaka]); assert.equal(calls,2); await cache.flush();
 const restarted=createWeatherCache(storage,async()=>{throw Error('Offline');},()=>instant+1000); await restarted.hydrate(); assert.equal(restarted.getSnapshot(dhaka).data.temperature,81.2); await restarted.refresh([dhaka]); assert.equal(restarted.getSnapshot(dhaka).data.temperature,81.2); assert.match(restarted.getSnapshot(dhaka).error,/Offline/); await restarted.flush();
});
test('favorites fetches are limited to three, deduplicated and fail independently without losing order', async () => {
 const locations=Array.from({length:10},(_,i)=>({...dhaka,id:String(i+1)})); let active=0,max=0,calls=0;
 const cache=createWeatherCache(memory(),async location=>{calls++;active++;max=Math.max(max,active);await tick();active--;if(location.id==='3') throw Error('Offline');return weather;},()=>instant);
 await cache.refresh([...locations,locations[0]]); assert.equal(max,3); assert.equal(calls,10); assert.match(cache.getSnapshot(locations[2]).error,/Offline/); assert.equal(cache.getSnapshot(locations[3]).data.temperature,81.2); await cache.flush();
});
test('corrupt, invalid, expired and future cache data cannot block real weather or startup', async () => {
 for(const raw of ['{', '{}', JSON.stringify({version:1,records:[{key:'bad',data:weather,updatedAt:instant}]}),JSON.stringify({version:1,records:[{key:`${dhaka.id}:${dhaka.latitude}:${dhaka.longitude}:F-mph-inch-v1`,data:{},updatedAt:instant}]})]) {
  const cache=createWeatherCache(memory({[WEATHER_CACHE_KEY]:raw}),async()=>weather,()=>instant); await cache.ensure(dhaka); assert.equal(cache.getSnapshot(dhaka).data.temperature,81.2); await cache.flush();
 }
 const storage=memory(); const cache=createWeatherCache(storage,async()=>weather,()=>instant); await cache.ensure(tokyo); await cache.flush();
 for(const now of [instant-1,instant+8*86400000]) {const c=createWeatherCache(storage,async()=>weather,()=>now); await c.hydrate(); assert.equal(c.getSnapshot(tokyo).data,undefined);}
});
test('empty favorites makes no weather requests; persistent cache remains bounded', async () => {
 let calls=0; const storage=memory(); const cache=createWeatherCache(storage,async()=>{calls++;return weather;},()=>instant); await cache.refresh([]); assert.equal(calls,0);
 await cache.refresh(Array.from({length:55},(_,i)=>({...dhaka,id:String(i+1)}))); await cache.flush(); assert.equal(JSON.parse(storage.values.get(WEATHER_CACHE_KEY)).records.length,50);
});
