import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useSyncExternalStore } from 'react';
import type { Location } from '@/types/weather';
import { createWeatherCache } from '@/services/weatherCache';
export const weatherCache = createWeatherCache(AsyncStorage);
export function useWeather(location?: Location) {
  const key = location ? `${location.id}:${location.latitude}:${location.longitude}` : '';
  const snapshot = useSyncExternalStore(weatherCache.subscribe, () => weatherCache.getSnapshot(location), () => weatherCache.getSnapshot(location));
  useEffect(() => { if (location) void weatherCache.ensure(location); }, [key, location]);
  return { ...snapshot, retry: () => location ? weatherCache.ensure(location, true) : Promise.resolve() };
}
