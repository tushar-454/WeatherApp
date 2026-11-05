import { useEffect, useState, useSyncExternalStore } from 'react';
import { createLocationSearch } from '@/services/locationSearch';
export function useLocationSearch(query: string) {
  const [store] = useState(() => createLocationSearch());
  const snapshot = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);
  useEffect(() => { store.setQuery(query); return store.cancel; }, [query, store]);
  return { ...snapshot, retry: store.retry, pending: query.trim().length >= 2 && (query !== snapshot.query || snapshot.status === 'loading') };
}
