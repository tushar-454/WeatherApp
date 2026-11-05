import { useEffect, useState, useSyncExternalStore } from 'react';
import { createLocationSearch, normalizeSearchQuery } from '@/services/locationSearch';
export function useLocationSearch(query: string) {
  const [store] = useState(() => createLocationSearch());
  const snapshot = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);
  useEffect(() => { store.setQuery(query); }, [query, store]);
  useEffect(() => store.cancel, [store]);
  return { ...snapshot, retry: store.retry, pending: query.trim().length >= 2 && (normalizeSearchQuery(query) !== normalizeSearchQuery(snapshot.query) || snapshot.status === 'loading') };
}
