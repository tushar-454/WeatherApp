import type { Location } from '../types/weather.ts';
import { normalizeLocation } from './validation.ts';
export function locationRoute(location: Location) {
  return { pathname: '/weather/[id]' as const, params: { id: location.id, name: location.name, latitude: String(location.latitude), longitude: String(location.longitude), country: location.country, countryCode: location.countryCode ?? '', admin1: location.admin1 ?? '', admin2: location.admin2 ?? '', admin3: location.admin3 ?? '', timezone: location.timezone ?? '' } };
}
export function locationFromParams(params: Record<string, string | string[] | undefined>): Location | undefined {
  const text = (key: string) => typeof params[key] === 'string' ? params[key] as string : undefined;
  const latitude = text('latitude'); const longitude = text('longitude');
  if (!latitude?.trim() || !longitude?.trim()) return;
  return normalizeLocation({ id: text('id'), name: text('name'), country: text('country'), countryCode: text('countryCode'), admin1: text('admin1'), admin2: text('admin2'), admin3: text('admin3'), timezone: text('timezone'), latitude: Number(latitude), longitude: Number(longitude) });
}
