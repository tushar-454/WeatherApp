import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createGeocodingService } from '../src/services/geocoding.ts';
import { createLocationSearch } from '../src/services/locationSearch.ts';
import { fetchJson } from '../src/services/http.ts';
import { dhaka, tokyo, deferred, tick } from './fixtures/weather.mjs';
process.env.EXPO_PUBLIC_GEOCODING_API_URL='https://geocoding-api.open-meteo.com/v1/search';
test('successful worldwide search safely encodes parameters, optional metadata, and caches 24h', async () => {
 let calls=0, now=0;
 const search=createGeocodingService(async url=>{ calls++; assert.equal(new URL(url).searchParams.get('name'),'Dha & ka'); return Response.json({results:[dhaka,{id:2,name:'Town',latitude:0,longitude:0}]}); },()=>now);
 const results=await search(' Dha & ka '); assert.equal(results[0].id,dhaka.id); assert.equal(results[1].country,''); assert.equal(results[1].timezone,undefined);
 await search('dha & ka'); assert.equal(calls,1); now=86400001; await search('Dha & ka'); assert.equal(calls,2);
});
test('empty and single character input do not fetch; successful empty response is supported', async () => {
 let calls=0; const search=createGeocodingService(async()=>{calls++; return Response.json({generationtime_ms:1});});
 assert.deepEqual(await search(''),[]); assert.deepEqual(await search('a'),[]); assert.equal(calls,0); assert.deepEqual(await search('none'),[]); assert.equal(calls,1);
});
test('malformed geocoding and failed HTTP responses reject', async () => {
 for(const data of [null,[],{results:{}},{error:true},{results:[{id:3,name:'Invalid',latitude:999,longitude:2}]}]) await assert.rejects(createGeocodingService(async()=>Response.json(data))('test'),/invalid|incomplete/);
 await assert.rejects(createGeocodingService(async()=>new Response('',{status:400}))('test'),/unavailable/);
});
test('cancelled geocoding does not populate cache or return late results', async () => {
 const controller=new AbortController(); const gate=deferred(); let calls=0;
 const search=createGeocodingService(async()=>{calls++; await gate.promise; return Response.json({results:[dhaka]});});
 const request=search('Dhaka',controller.signal); controller.abort(); gate.resolve(); await assert.rejects(request,{name:'AbortError'});
 await search('Dhaka'); assert.equal(calls,2);
 const aborted=new AbortController(); aborted.abort(); await assert.rejects(search('Dhaka',aborted.signal),{name:'AbortError'});
});
test('debounce cancels previous query and out-of-order responses cannot replace latest results', async () => {
 const calls=[]; const search=createLocationSearch((query,signal)=>{ const gate=deferred(); calls.push({query,signal,...gate}); return gate.promise; },1);
 search.setQuery('Dha'); await tick(); search.setQuery('Tokyo'); await tick();
 assert.equal(calls[0].signal.aborted,true); calls[1].resolve([tokyo]); await tick(); calls[0].resolve([dhaka]); await tick();
 assert.equal(search.getSnapshot().results[0].id,tokyo.id); assert.equal(search.getSnapshot().status,'success');
 search.setQuery('D'); assert.equal(search.getSnapshot().status,'idle'); search.cancel();
});
test('search keeps previous rows during loading and errors, retry succeeds, disposal cancels', async () => {
 let fail=false, count=0;
 const store=createLocationSearch(async()=>{count++; if(fail) throw Error('Offline'); return [dhaka];},1);
 store.setQuery('Dhaka'); await tick(); fail=true; store.setQuery('Tokyo'); assert.equal(store.getSnapshot().results[0].id,dhaka.id); await tick(); assert.equal(store.getSnapshot().status,'error');
 fail=false; store.retry(); await tick(); assert.equal(store.getSnapshot().status,'success'); store.setQuery('London'); store.cancel(); await tick(); assert.equal(count,3);
});
test('HTTP handles malformed JSON, timeout, abort and a bounded retry after transient failure', async () => {
 await assert.rejects(fetchJson('https://example.com',undefined,async()=>new Response('{')),/unreadable/);
 let calls=0; const response=await fetchJson('https://example.com',undefined,async()=>++calls===1?new Response('',{status:503}):Response.json({ok:true})); assert.deepEqual(response,{ok:true}); assert.equal(calls,2);
 const controller=new AbortController();
 const fetcher=async(_url,{signal})=>new Promise((_,reject)=>signal.addEventListener('abort',()=>reject(Error('aborted')),{once:true}));
 const aborted=fetchJson('https://example.com',controller.signal,fetcher); controller.abort(); await assert.rejects(aborted,{name:'AbortError'});
 await assert.rejects(fetchJson('https://example.com',undefined,fetcher,1),/timed out/);
});

test('default debounce waits exactly 250ms and each keystroke resets the timer', async t => {
 t.mock.timers.enable({ apis: ['setTimeout'] });
 const calls=[]; const search=createLocationSearch(async query => { calls.push(query); return [dhaka]; });
 search.setQuery(''); search.setQuery('D'); t.mock.timers.tick(1000); assert.equal(calls.length,0);
 search.setQuery('Dh'); t.mock.timers.tick(100); search.setQuery('Dha');
 t.mock.timers.tick(100); search.setQuery('Dhak'); t.mock.timers.tick(100); search.setQuery('Dhaka');
 assert.equal(search.getSnapshot().query,'Dhaka'); assert.equal(calls.length,0);
 t.mock.timers.tick(249); assert.equal(calls.length,0); t.mock.timers.tick(1); assert.deepEqual(calls,['Dhaka']);
 await Promise.resolve(); assert.equal(search.getSnapshot().status,'success'); search.cancel();
});

test('unchanged normalized query deduplicates pending and completed requests; retry remains explicit', async t => {
 t.mock.timers.enable({ apis: ['setTimeout'] });
 const calls=[]; const gate=deferred(); const store=createLocationSearch((query,signal)=>{calls.push({query,signal});return gate.promise;});
 store.setQuery(' Dhaka '); t.mock.timers.tick(100); store.setQuery('DHAKA');
 t.mock.timers.tick(150); assert.equal(calls.length,1); assert.equal(calls[0].signal.aborted,false);
 store.setQuery('dhaka'); t.mock.timers.tick(250); assert.equal(calls.length,1);
 gate.resolve([dhaka]); await Promise.resolve(); store.setQuery(' DHAKA '); t.mock.timers.tick(250); assert.equal(calls.length,1);
 store.retry(); t.mock.timers.tick(250); assert.equal(calls.length,2); store.cancel();
});

test('clearing input or disposing prevents ignored-abort responses from publishing', async t => {
 t.mock.timers.enable({ apis: ['setTimeout'] });
 for (const clear of [true,false]) {
  const gate=deferred(); let signal; const store=createLocationSearch((_query,s)=>{signal=s;return gate.promise;});
  store.setQuery('Dhaka'); t.mock.timers.tick(250);
  if(clear)store.setQuery('');else store.cancel();
  assert.equal(signal.aborted,true); const snapshot=store.getSnapshot(); gate.resolve([dhaka]); await Promise.resolve();
  assert.equal(store.getSnapshot(),snapshot);
 }
});
