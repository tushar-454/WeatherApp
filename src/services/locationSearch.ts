import type { Location } from '../types/weather.ts';
import { searchLocations } from './geocoding.ts';
import { isAbort } from './http.ts';
export const normalizeSearchQuery = (query: string) => query.trim().toLocaleLowerCase();
export type SearchState = { query: string; results: Location[]; status: 'idle' | 'loading' | 'success' | 'error'; error?: string };
// Request identity protects even against transports that ignore AbortSignal.
export function createLocationSearch(search = searchLocations, debounceMs = 250) {
  let snapshot: SearchState = { query: '', results: [], status: 'idle' };
  let timer: ReturnType<typeof setTimeout> | undefined; let controller: AbortController | undefined; let identity = 0; let active = false;
  const listeners = new Set<() => void>();
  function publish(next: SearchState) { snapshot = next; listeners.forEach(fn => fn()); }
  function cancel() { active = false; identity++; clearTimeout(timer); controller?.abort(); }
  function setQuery(query: string, force = false) {
    query = query.trim();
    if (!force && normalizeSearchQuery(query) === normalizeSearchQuery(snapshot.query) && (snapshot.status === 'success' || (snapshot.status === 'loading' && active))) return;
    cancel(); const requestId = identity;
    if (query.trim().length < 2) { publish({ query, results: [], status: 'idle' }); return; }
    active = true;
    publish({ query, results: snapshot.results, status: 'loading' });
    timer = setTimeout(async () => {
      controller = new AbortController();
      try {
        const results = await search(query, controller.signal);
        if (requestId === identity) { active = false; publish({ query, results, status: 'success' }); }
      } catch (error) {
        if (requestId === identity && !isAbort(error)) { active = false; publish({ query, results: snapshot.results, status: 'error', error: error instanceof Error ? error.message : 'Search is unavailable. Try again.' }); }
      }
    }, debounceMs);
  }
  return { getSnapshot: () => snapshot, setQuery, cancel, retry: () => setQuery(snapshot.query, true), subscribe(fn: () => void) { listeners.add(fn); return () => { listeners.delete(fn); }; } };
}
