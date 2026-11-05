import type { Location } from '../types/weather.ts';
export const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);
export const finite = (value: unknown): number | null => typeof value === 'number' && Number.isFinite(value) ? value : null;
export const unixTime = (value: unknown): number | null => { const n = finite(value); return n !== null && n >= 0 && n <= 253402300799 ? n : null; };
export function validCoordinates(latitude: unknown, longitude: unknown): boolean {
  return finite(latitude) !== null && finite(longitude) !== null && Math.abs(latitude as number) <= 90 && Math.abs(longitude as number) <= 180;
}
export function validTimezone(value: unknown): value is string {
  if (typeof value !== 'string' || !value) return false;
  try { new Intl.DateTimeFormat('en-US', { timeZone: value }).format(); return true; } catch { return false; }
}
export function normalizeLocation(value: unknown): Location | undefined {
  if (!isRecord(value) || (typeof value.id !== 'number' && typeof value.id !== 'string') || !/^[1-9]\d*$/.test(String(value.id)) || !Number.isSafeInteger(Number(value.id)) || typeof value.name !== 'string' || !value.name.trim() || !validCoordinates(value.latitude, value.longitude)) return;
  const text = (v: unknown) => typeof v === 'string' && v.trim() ? v.trim() : undefined;
  return {
    id: String(value.id), name: value.name.trim(), latitude: value.latitude as number, longitude: value.longitude as number,
    country: text(value.country) ?? '', countryCode: text(value.countryCode ?? value.country_code),
    admin1: text(value.admin1), admin2: text(value.admin2), admin3: text(value.admin3),
    timezone: validTimezone(value.timezone) ? value.timezone : undefined,
  };
}
export function locationSubtitle(location: Location): string {
  return [...new Set([location.admin3, location.admin2, location.admin1, location.country || location.countryCode].filter((v): v is string => !!v && v !== location.name))].join(', ');
}
