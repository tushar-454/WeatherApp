import { geocodingEndpoint } from '../config/api.ts';
import type { Location } from '../types/weather.ts';
import { fetchJson, abortError } from './http.ts';
import { isRecord, normalizeLocation } from './validation.ts';
const TTL = 24 * 60 * 60 * 1000;
export function createGeocodingService(fetcher: typeof fetch = fetch, now = Date.now) {
  const cache = new Map<string, { at: number; results: Location[] }>();
  return async function searchLocations(query: string, signal?: AbortSignal): Promise<Location[]> {
    if (signal?.aborted) throw abortError();
    const name = query.trim();
    if (name.length < 2) return [];
    const endpoint = geocodingEndpoint();
    const key = `${endpoint}:${name.toLocaleLowerCase()}`;
    const saved = cache.get(key);
    if (saved && now() - saved.at < TTL) return saved.results;
    const url = new URL(endpoint);
    url.searchParams.set('name', name); url.searchParams.set('count', '10');
    url.searchParams.set('language', 'en'); url.searchParams.set('format', 'json');
    const data = await fetchJson(url.toString(), signal, fetcher);
    if (!isRecord(data) || data.error || (data.results !== undefined && !Array.isArray(data.results))) throw new Error('Location search returned an invalid response. Please try again.');
    const results = (data.results ?? []) as unknown[];
    const normalized = results.map(normalizeLocation).filter((v): v is Location => !!v);
    if (results.length && !normalized.length) throw new Error('Location search returned incomplete locations. Please try again.');
    const unique = [...new Map(normalized.map(v => [v.id, v])).values()];
    if (signal?.aborted) throw abortError();
    cache.delete(key); cache.set(key, { at: now(), results: unique });
    if (cache.size > 100) cache.delete(cache.keys().next().value!);
    return unique;
  };
}
export const searchLocations = createGeocodingService();
// Open-Meteo documents /v1/get for resolving an ID-only deep link.
export async function lookupLocation(id: string, signal?: AbortSignal): Promise<Location> {
  if (!/^[1-9]\d*$/.test(id)) throw new Error('This location link is invalid. Search for the city again.');
  const url = new URL(geocodingEndpoint()); url.pathname = '/v1/get'; url.searchParams.set('id', id); url.searchParams.set('language', 'en');
  const result = normalizeLocation(await fetchJson(url.toString(), signal));
  if (!result || result.id !== id) throw new Error('This location is unavailable. Search for the city again.');
  return result;
}
