import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useState, useSyncExternalStore, type ReactNode } from 'react';
import { weatherCache } from '@/hooks/useWeather';
import { createFavoritesStore } from './favorites';
const FavoritesContext = createContext<ReturnType<typeof createFavoritesStore> | null>(null);
export function FavoritesProvider({ children }: { children: ReactNode }) {
  const [store] = useState(() => createFavoritesStore(AsyncStorage));
  useEffect(() => {
    let startupRefreshed = false;
    const refreshRestored = () => {
      const saved = store.getSnapshot();
      if (saved.status === 'ready' && !startupRefreshed) {
        startupRefreshed = true;
        void weatherCache.refresh(saved.locations);
      }
    };
    const unsubscribe = store.subscribe(refreshRestored);
    void weatherCache.hydrate();
    void store.load();
    refreshRestored();
    return unsubscribe;
  }, [store]);
  return <FavoritesContext.Provider value={store}>{children}</FavoritesContext.Provider>;
}
export function useFavorites() {
  const store = useContext(FavoritesContext);
  if (!store) throw new Error('useFavorites requires FavoritesProvider');
  const snapshot = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);
  return { ...snapshot, isFavorite: store.isFavorite, addFavorite: store.addFavorite, removeFavorite: store.removeFavorite, toggleFavorite: store.toggleFavorite, reload: store.load, retrySave: store.retrySave };
}
