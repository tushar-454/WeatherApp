import type { DailyForecast } from '../data/weather';

export function formatTemperature(fahrenheit: number, unit: 'F' | 'C' = 'F'): string {
  return `${Math.round(unit === 'C' ? (fahrenheit - 32) * 5 / 9 : fahrenheit)}°`;
}

export function getForecastBounds(days: DailyForecast[]) {
  if (!days.length) return { min: 0, max: 0 };
  return { min: Math.min(...days.map(day => day.low)), max: Math.max(...days.map(day => day.high)) };
}

export function getTemperatureRange(low: number, high: number, min: number, max: number) {
  if (max <= min) return { left: 0, width: 1 };
  const left = Math.max(0, Math.min(1, (low - min) / (max - min)));
  const right = Math.max(left, Math.min(1, (high - min) / (max - min)));
  return { left, width: right - left };
}
