import type { Location, Storage, WeatherLocation } from '../types/weather.ts';
import { fetchWeather } from './weather.ts';
import { isRecord, finite, validTimezone, unixTime } from './validation.ts';
export const WEATHER_CACHE_KEY = 'weather.forecasts.v1';
export const WEATHER_FRESH_MS = 15 * 60 * 1000;
const MAX_ENTRIES = 50;
const validDate = (value: unknown): value is string => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(`${value}T12:00:00Z`)) && new Date(`${value}T12:00:00Z`).toISOString().slice(0, 10) === value;
const MAX_AGE = 7 * 24 * 60 * 60 * 1000;
export type WeatherSnapshot = { data?: WeatherLocation; updatedAt?: number; loading: boolean; error?: string };
const EMPTY: WeatherSnapshot = { loading: false };
export function weatherKey(location: Location): string {
  return `${location.id}:${location.latitude}:${location.longitude}:C-mph-inch-v1`;
}
function validWeather(value: unknown): value is WeatherLocation {
  if (!isRecord(value) || !validTimezone(value.timezone) || unixTime(value.observedAt) === null || !isRecord(value.units) || typeof value.units.windSpeed !== 'string' || typeof value.units.precipitation !== 'string') return false;
  const nullable = (v: unknown) => v === null || finite(v) !== null;
  const conditions = ['sunny', 'partly-cloudy', 'partly-cloudy-night', 'cloudy', 'rain', 'clear', 'fog', 'snow', 'thunderstorm', 'unknown'];
  return ['temperature', 'high', 'low', 'humidity', 'feelsLike', 'precipitation', 'windSpeed'].every(k => nullable(value[k])) && typeof value.condition === 'string' && typeof value.summary === 'string' && conditions.includes(value.conditionType as string) && ['day', 'haze', 'night', 'rain'].includes(value.backgroundType as string)
    && Array.isArray(value.hourlyForecast) && value.hourlyForecast.length <= 192 && value.hourlyForecast.every(row => isRecord(row) && unixTime(row.time) !== null && typeof row.hour === 'string' && nullable(row.temperature) && nullable(row.humidity) && nullable(row.precipitationProbability) && conditions.includes(row.conditionType as string))
    && Array.isArray(value.weeklyForecast) && value.weeklyForecast.length === 7 && value.weeklyForecast.every(row => isRecord(row) && validDate(row.date) && typeof row.day === 'string' && nullable(row.low) && nullable(row.high) && nullable(row.sunrise) && nullable(row.sunset) && nullable(row.uvIndex) && conditions.includes(row.conditionType as string));
}
export function createWeatherCache(storage: Storage, request = fetchWeather, now = Date.now) {
  const entries = new Map<string, WeatherSnapshot>();
  const listeners = new Set<() => void>();
  const pending = new Map<string, Promise<void>>();
  const queue: (() => void)[] = [];
  let active = 0; let hydration: Promise<void> | undefined; let persistTimer: ReturnType<typeof setTimeout> | undefined;
  let writes = Promise.resolve();
  function emit() { listeners.forEach(listener => listener()); }
  function prune() {
    if (entries.size <= MAX_ENTRIES) return;
    const candidates = [...entries].filter(([key]) => !pending.has(key)).sort((a, b) => (a[1].updatedAt ?? 0) - (b[1].updatedAt ?? 0));
    for (const [key] of candidates) { if (entries.size <= MAX_ENTRIES) break; entries.delete(key); }
  }
  function persist() {
    clearTimeout(persistTimer);
    persistTimer = setTimeout(() => { void writeCache(); }, 300);
  }
  function writeCache() {
    const records = [...entries].filter(([, v]) => v.data && v.updatedAt && now() - v.updatedAt < MAX_AGE).sort((a, b) => b[1].updatedAt! - a[1].updatedAt!).slice(0, MAX_ENTRIES).map(([key, v]) => ({ key, data: v.data, updatedAt: v.updatedAt }));
    writes = writes.then(() => storage.setItem(WEATHER_CACHE_KEY, JSON.stringify({ version: 1, records }))).then(() => {}, () => {});
    return writes;
  }
  function hydrate() {
    return hydration ??= (async () => {
      try {
        const raw = await storage.getItem(WEATHER_CACHE_KEY);
        if (!raw || raw.length > 6000000) return;
        const saved: unknown = JSON.parse(raw);
        if (!isRecord(saved) || saved.version !== 1 || !Array.isArray(saved.records)) return;
        for (const record of saved.records.slice(0, MAX_ENTRIES)) {
          if (!isRecord(record) || typeof record.key !== 'string' || !/^[1-9]\d*:-?\d+(\.\d+)?:-?\d+(\.\d+)?:[CF]-mph-inch-v1$/.test(record.key) || finite(record.updatedAt) === null || !validWeather(record.data)) continue;
          const updatedAt = record.updatedAt as number;
          const key = record.key.replace(':F-mph-inch-v1', ':C-mph-inch-v1');
          if (updatedAt > now() || now() - updatedAt >= MAX_AGE || entries.has(key)) continue;
          // Migrate the old Fahrenheit cache once; never mutate persisted objects.
          const celsius = (n: number | null) => n === null ? null : (n - 32) * 5 / 9;
          const old = record.data;
          const data = record.key.includes(':F-mph-inch-v1') ? {
            ...old, temperature: celsius(old.temperature), feelsLike: celsius(old.feelsLike), high: celsius(old.high), low: celsius(old.low),
            hourlyForecast: old.hourlyForecast.map(row => ({ ...row, temperature: celsius(row.temperature) })),
            weeklyForecast: old.weeklyForecast.map(row => ({ ...row, high: celsius(row.high), low: celsius(row.low) })),
          } : old;
          entries.set(key, { data, updatedAt, loading: false });
        }
        emit();
      } catch { /* A corrupt cache must never block live requests or Favorites. */ }
    })();
  }
  async function slot<T>(work: () => Promise<T>): Promise<T> {
    if (active >= 3) await new Promise<void>(resolve => queue.push(resolve));
    else active++;
    try { return await work(); } finally { const next = queue.shift(); if (next) next(); else active--; }
  }
  function ensure(location: Location, force = false): Promise<void> {
    const key = weatherKey(location);
    const underway = pending.get(key); if (underway) return underway;
    const task = (async () => {
      await hydrate();
      const saved = entries.get(key);
      if (!force && saved?.data && now() - saved.updatedAt! < WEATHER_FRESH_MS) return;
      entries.set(key, { ...saved, loading: true, error: undefined }); emit();
      try {
        const data = await slot(() => request(location));
        entries.set(key, { data, updatedAt: now(), loading: false }); persist();
      } catch (error) {
        entries.set(key, { ...entries.get(key), loading: false, error: error instanceof Error ? error.message : 'Weather is unavailable. Please try again.' });
      } finally { emit(); }
    })().finally(() => { pending.delete(key); prune(); });
    pending.set(key, task); return task;
  }
  return {
    hydrate, ensure,
    getSnapshot: (location?: Location) => location ? entries.get(weatherKey(location)) ?? EMPTY : EMPTY,
    subscribe(listener: () => void) { listeners.add(listener); return () => { listeners.delete(listener); }; },
    refresh: (locations: readonly Location[]) => Promise.all(locations.map(location => ensure(location, true))),
    async flush() { clearTimeout(persistTimer); await writeCache(); },
  };
}
