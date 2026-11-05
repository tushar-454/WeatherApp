import type { Storage } from '../types/weather.ts';
import type { TemperatureUnit } from '../utils/temperature.ts';
export const TEMPERATURE_UNIT_STORAGE_KEY = 'weather.temperatureUnit.v1';

export function createTemperatureUnitStore(storage: Storage) {
  let snapshot: { unit: TemperatureUnit; ready: boolean; saveError: boolean } = { unit: 'celsius', ready: false, saveError: false };
  const listeners = new Set<() => void>();
  let loading: Promise<void> | undefined;
  let writes = Promise.resolve();
  function publish(next: typeof snapshot) { snapshot = next; listeners.forEach(fn => fn()); }
  function load() {
    return loading ??= (async () => {
      let unit: TemperatureUnit = 'celsius';
      try {
        const saved = await storage.getItem(TEMPERATURE_UNIT_STORAGE_KEY);
        if (saved === 'fahrenheit' || saved === 'celsius') unit = saved;
      } catch { /* Unavailable preferences fall back to Celsius. */ }
      publish({ unit, ready: true, saveError: false });
    })();
  }
  function setUnit(unit: TemperatureUnit) {
    if (!snapshot.ready || (unit !== 'celsius' && unit !== 'fahrenheit')) return;
    publish({ ...snapshot, unit, saveError: false });
    writes = writes.then(async () => {
      try { await storage.setItem(TEMPERATURE_UNIT_STORAGE_KEY, unit); publish({ ...snapshot, saveError: false }); }
      catch { publish({ ...snapshot, saveError: true }); }
    });
  }
  return { getSnapshot: () => snapshot, load, setUnit, flush: () => writes,
    subscribe(fn: () => void) { listeners.add(fn); return () => { listeners.delete(fn); }; } };
}
