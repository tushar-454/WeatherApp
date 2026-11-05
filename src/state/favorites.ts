import type { Location, Storage } from '../types/weather.ts';
import { normalizeLocation, isRecord } from '../services/validation.ts';
import { legacyLocations } from '../data/legacyLocations.ts';
export const LEGACY_FAVORITES_STORAGE_KEY = 'weather.favoriteLocationIds.v1';
export const FAVORITES_STORAGE_KEY = 'weather.favoriteLocations.v2';
type Snapshot = { locations: readonly Location[]; unresolvedLegacyIds: readonly string[]; status: 'loading' | 'ready' | 'error'; saveError: boolean };
export function parseFavoriteIds(raw: string | null): string[] {
  const value: unknown = raw === null ? [] : JSON.parse(raw);
  if (!Array.isArray(value)) throw Error('Invalid favorites');
  return [...new Set(value.filter((id): id is string => typeof id === 'string' && id.trim().length > 0))];
}
export function createFavoritesStore(storage: Storage) {
  let snapshot: Snapshot = { locations: [], unresolvedLegacyIds: [], status: 'loading', saveError: false };
  const listeners = new Set<() => void>();
  let loading: Promise<void> | undefined; let writes = Promise.resolve();
  function publish(next: Snapshot) { snapshot = next; listeners.forEach(fn => fn()); }
  function save() {
    const value = JSON.stringify({ version: 2, locations: snapshot.locations, unresolvedLegacyIds: snapshot.unresolvedLegacyIds });
    writes = writes.then(async () => {
      try { await storage.setItem(FAVORITES_STORAGE_KEY, value); publish({ ...snapshot, saveError: false }); }
      catch { publish({ ...snapshot, saveError: true }); }
    });
  }
  function load() {
    if (loading || snapshot.status === 'ready') return loading ?? Promise.resolve();
    publish({ ...snapshot, status: 'loading' });
    loading = (async () => {
      try {
        const raw = await storage.getItem(FAVORITES_STORAGE_KEY);
        let locations: Location[] = []; let unresolvedLegacyIds: string[] = [];
        if (raw !== null) {
          const value: unknown = JSON.parse(raw);
          if (!isRecord(value) || value.version !== 2 || !Array.isArray(value.locations) || !Array.isArray(value.unresolvedLegacyIds)) throw Error();
          const parsed = value.locations.map(normalizeLocation);
          if (parsed.some(v => !v) || value.unresolvedLegacyIds.some(id => typeof id !== 'string')) throw Error();
          locations = parsed as Location[]; unresolvedLegacyIds = value.unresolvedLegacyIds as string[];
        } else {
          const legacy = parseFavoriteIds(await storage.getItem(LEGACY_FAVORITES_STORAGE_KEY));
          for (const id of legacy) { const location = legacyLocations[id]; if (location) locations.push(location); else unresolvedLegacyIds.push(id); }
        }
        locations = [...new Map(locations.map(location => [location.id, location])).values()];
        publish({ locations, unresolvedLegacyIds: [...new Set(unresolvedLegacyIds)], status: 'ready', saveError: false });
        // Keep v1 untouched as a recovery backup. Only persist a successful migration.
        if (raw === null && (locations.length || unresolvedLegacyIds.length)) save();
      } catch { publish({ ...snapshot, status: 'error' }); }
      finally { loading = undefined; }
    })();
    return loading;
  }
  function update(location: Location, operation: 'add' | 'remove' | 'toggle') {
    if (snapshot.status !== 'ready') return;
    const valid = normalizeLocation(location); if (!valid) return;
    const exists = snapshot.locations.some(item => item.id === valid.id);
    const remove = operation === 'remove' || (operation === 'toggle' && exists);
    if ((remove && !exists) || (!remove && exists)) return;
    publish({ ...snapshot, locations: remove ? snapshot.locations.filter(item => item.id !== valid.id) : [...snapshot.locations, valid] });
    save();
  }
  return {
    getSnapshot: () => snapshot,
    subscribe(fn: () => void) { listeners.add(fn); return () => { listeners.delete(fn); }; }, load,
    isFavorite: (id: string) => snapshot.locations.some(item => item.id === id),
    addFavorite: (location: Location) => update(location, 'add'), removeFavorite: (location: Location) => update(location, 'remove'), toggleFavorite: (location: Location) => update(location, 'toggle'),
    retrySave: save, flush: () => writes,
  };
}
