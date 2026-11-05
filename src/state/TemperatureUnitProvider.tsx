import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useState, useSyncExternalStore, type ReactNode } from 'react';
import { createTemperatureUnitStore } from './temperatureUnit';

const TemperatureUnitContext = createContext<ReturnType<typeof createTemperatureUnitStore> | null>(null);
export function TemperatureUnitProvider({ children }: { children: ReactNode }) {
  const [store] = useState(() => createTemperatureUnitStore(AsyncStorage));
  useEffect(() => { void store.load(); }, [store]);
  return <TemperatureUnitContext.Provider value={store}>{children}</TemperatureUnitContext.Provider>;
}
export function useTemperatureUnit() {
  const store = useContext(TemperatureUnitContext);
  if (!store) throw new Error('useTemperatureUnit requires TemperatureUnitProvider');
  const snapshot = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);
  return { ...snapshot, setUnit: store.setUnit };
}
