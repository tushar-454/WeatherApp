export type TemperatureUnit = 'celsius' | 'fahrenheit';

export function temperatureSuffix(unit: TemperatureUnit): string {
  return unit === 'fahrenheit' ? '°F' : '°C';
}

// Weather state and cache always contain Celsius. Conversion is display-only.
export function temperatureNumber(celsius: number | null | undefined, unit: TemperatureUnit = 'celsius'): string {
  if (typeof celsius !== 'number' || !Number.isFinite(celsius)) return '—';
  return String(Math.round(unit === 'fahrenheit' ? celsius * 9 / 5 + 32 : celsius));
}

export function formatTemperature(celsius: number | null | undefined, unit: TemperatureUnit = 'celsius'): string {
  const value = temperatureNumber(celsius, unit);
  return value === '—' ? value : `${value}${temperatureSuffix(unit)}`;
}
