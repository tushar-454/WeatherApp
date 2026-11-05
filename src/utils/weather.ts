import type { DailyForecast } from '../types/weather.ts';
export function formatTemperature(fahrenheit: number | null | undefined, unit: 'F' | 'C' = 'F'): string {
  return typeof fahrenheit === 'number' && Number.isFinite(fahrenheit) ? `${Math.round(unit === 'C' ? (fahrenheit - 32) * 5 / 9 : fahrenheit)}°` : '—';
}
export function getForecastBounds(days: Pick<DailyForecast, 'low' | 'high'>[]) {
  const values = days.flatMap(day => [day.low, day.high]).filter((n): n is number => typeof n === 'number' && Number.isFinite(n));
  return values.length ? { min: Math.min(...values), max: Math.max(...values) } : { min: 0, max: 0 };
}
export function getTemperatureRange(low: number | null, high: number | null, min: number, max: number) {
  if (low === null || high === null || ![low, high, min, max].every(Number.isFinite) || high < low) return { left: 0, width: 0 };
  if (max <= min) return { left: 0, width: 1 };
  const left = Math.max(0, Math.min(1, (low - min) / (max - min)));
  const right = Math.max(left, Math.min(1, (high - min) / (max - min)));
  return { left, width: right - left };
}
