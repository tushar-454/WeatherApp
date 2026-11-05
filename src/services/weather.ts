import { weatherEndpoint } from '../config/api.ts';
import type { Location } from '../types/weather.ts';
import { fetchJson } from './http.ts';
import { validCoordinates } from './validation.ts';
import { mapWeatherResponse } from './weatherMapper.ts';
export function buildWeatherUrl(location: Pick<Location, 'latitude' | 'longitude'>) {
  if (!validCoordinates(location.latitude, location.longitude)) throw new Error('This location has invalid coordinates. Search for it again.');
  const url = new URL(weatherEndpoint());
  const params = { latitude: String(location.latitude), longitude: String(location.longitude), current: 'temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m', hourly: 'temperature_2m,relative_humidity_2m,precipitation_probability,weather_code,is_day', daily: 'weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max', forecast_days: '7', timezone: 'auto', timeformat: 'unixtime', temperature_unit: 'fahrenheit', wind_speed_unit: 'mph', precipitation_unit: 'inch' };
  Object.entries(params).forEach(([key, value]) => url.searchParams.set(key, value));
  return url.toString();
}
export async function fetchWeather(location: Location, signal?: AbortSignal) {
  return mapWeatherResponse(await fetchJson(buildWeatherUrl(location), signal));
}
