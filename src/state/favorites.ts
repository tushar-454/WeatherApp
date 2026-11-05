export const FAVORITES_STORAGE_KEY = 'weather.favoriteLocationIds.v1';

type Storage = {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<unknown>;
};
type Snapshot = { favoriteIds: readonly string[]; status: 'loading' | 'ready' | 'error'; saveError: boolean };

export function parseFavoriteIds(raw: string | null): string[] {
  try {
    const value: unknown = raw === null ? [] : JSON.parse(raw);
    return Array.isArray(value) ? [...new Set(value.filter((id): id is string => typeof id === 'string' && id.trim().length > 0))] : [];
  } catch { return []; }
}

export function createFavoritesStore(storage: Storage, validId: (id: string) => boolean) {
  let snapshot: Snapshot = { favoriteIds: [], status: 'loading', saveError: false };
  const listeners = new Set<() => void>();
  let loading: Promise<void> | undefined;
  let writes = Promise.resolve();
  function publish(next: Snapshot) {
    snapshot = next;
    listeners.forEach(listener => listener());
  }
  function load() {
    if (loading || snapshot.status === 'ready') return loading ?? Promise.resolve();
    publish({ ...snapshot, status: 'loading' });
    loading = (async () => {
      try {
        const raw = await storage.getItem(FAVORITES_STORAGE_KEY);
        publish({ favoriteIds: parseFavoriteIds(raw).filter(validId), status: 'ready', saveError: false });
      } catch {
        // A failed read must never allow an empty list to overwrite saved data.
        publish({ ...snapshot, status: 'error' });
      } finally { loading = undefined; }
    })();
    return loading;
  }
  function update(id: string, operation: 'add' | 'remove' | 'toggle') {
    if (snapshot.status !== 'ready' || !validId(id)) return;
    const exists = snapshot.favoriteIds.includes(id);
    const remove = operation === 'remove' || (operation === 'toggle' && exists);
    if ((remove && !exists) || (!remove && exists)) return;
    const favoriteIds = remove ? snapshot.favoriteIds.filter(item => item !== id) : [...snapshot.favoriteIds, id];
    publish({ ...snapshot, favoriteIds });
    // Queue every snapshot in order. A failed write does not poison later saves.
    writes = writes.then(async () => {
      try {
        await storage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(favoriteIds));
        publish({ ...snapshot, saveError: false });
      } catch { publish({ ...snapshot, saveError: true }); }
    });
  }
  return {
    getSnapshot: () => snapshot,
    subscribe(listener: () => void) { listeners.add(listener); return () => { listeners.delete(listener); }; },
    load,
    isFavorite: (id: string) => snapshot.favoriteIds.includes(id),
    addFavorite: (id: string) => update(id, 'add'),
    removeFavorite: (id: string) => update(id, 'remove'),
    toggleFavorite: (id: string) => update(id, 'toggle'),
    flush: () => writes,
  };
}
