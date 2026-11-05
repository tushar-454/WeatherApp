import type { BackgroundType, DailyForecast, HourlyForecast, WeatherCondition, WeatherLocation } from '../types/weather.ts';
import { finite, isRecord, validTimezone, unixTime } from './validation.ts';
export function mapWeatherCode(code: unknown, isDay: boolean | null = true): { condition: string; conditionType: WeatherCondition; backgroundType: BackgroundType } {
  let condition = 'Conditions unavailable'; let conditionType: WeatherCondition = 'unknown';
  if (code === 0 || code === 1) { condition = code === 1 ? 'Mainly Clear' : isDay === false ? 'Clear' : 'Clear Skies'; conditionType = isDay === false ? 'clear' : isDay === null ? 'unknown' : 'sunny'; }
  else if (code === 2) { condition = 'Partly Cloudy'; conditionType = isDay === false ? 'partly-cloudy-night' : 'partly-cloudy'; }
  else if (code === 3) { condition = 'Cloudy'; conditionType = 'cloudy'; }
  else if (code === 45 || code === 48) { condition = 'Foggy'; conditionType = 'fog'; }
  else if ([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82].includes(code as number)) { condition = 'Rainy'; conditionType = 'rain'; }
  else if ([71, 73, 75, 77, 85, 86].includes(code as number)) { condition = 'Snowy'; conditionType = 'snow'; }
  else if ([95, 96, 99].includes(code as number)) { condition = 'Thunderstorm'; conditionType = 'thunderstorm'; }
  const backgroundType = conditionType === 'rain' || conditionType === 'thunderstorm' ? 'rain' : isDay === false ? 'night' : ['fog', 'cloudy', 'snow'].includes(conditionType) ? 'haze' : 'day';
  return { condition, conditionType, backgroundType };
}
export function formatLocalTime(time: number, timezone: string, options: Intl.DateTimeFormatOptions = { hour: 'numeric', minute: '2-digit' }) {
  return new Intl.DateTimeFormat('en-US', { ...options, timeZone: timezone }).format(new Date(time * 1000));
}
export function localDate(time: number, timezone: string): string {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date(time * 1000));
  return ['year', 'month', 'day'].map(type => parts.find(part => part.type === type)!.value).join('-');
}
const numberAt = (record: Record<string, unknown>, key: string, index: number) => Array.isArray(record[key]) ? finite(record[key][index]) : null;
const bounded = (value: number | null, min: number, max: number) => value !== null && value >= min && value <= max ? value : null;
export function mapWeatherResponse(raw: unknown): WeatherLocation {
  if (!isRecord(raw) || raw.error || !isRecord(raw.current) || !validTimezone(raw.timezone) || unixTime(raw.current.time) === null) throw new Error('The weather service returned incomplete data. Please try again.');
  const current = raw.current; const timezone = raw.timezone; const observedAt = current.time as number;
  const currentUnits = isRecord(raw.current_units) ? raw.current_units : {};
  const hourlyUnits = isRecord(raw.hourly_units) ? raw.hourly_units : {};
  const dailyUnits = isRecord(raw.daily_units) ? raw.daily_units : {};
  const temperature = (v: unknown, unit: unknown) => { const n = finite(v); return n === null ? null : unit === '°C' ? n : unit === '°F' ? (n - 32) * 5 / 9 : null; };
  const hourly = isRecord(raw.hourly) ? raw.hourly : {};
  const daily = isRecord(raw.daily) ? raw.daily : {};
  const times = Array.isArray(hourly.time) ? hourly.time : [];
  const hourlyForecast: HourlyForecast[] = times.slice(0, 192).flatMap((time, i) => {
    if (unixTime(time) === null) return [];
    const day = numberAt(hourly, 'is_day', i);
    return [{ time: time as number, hour: formatLocalTime(time as number, timezone, { hour: 'numeric' }).replace(/\s/g, ''), temperature: temperature(numberAt(hourly, 'temperature_2m', i), hourlyUnits.temperature_2m), conditionType: mapWeatherCode(numberAt(hourly, 'weather_code', i), day === 1 ? true : day === 0 ? false : null).conditionType, humidity: bounded(numberAt(hourly, 'relative_humidity_2m', i), 0, 100), precipitationProbability: bounded(numberAt(hourly, 'precipitation_probability', i), 0, 100) }];
  });
  // Daily boundaries use the API's response offset; hourly instants use its IANA timezone (DST aware).
  const dates = Array.isArray(daily.time) ? daily.time : [];
  const suppliedOffset = finite(raw.utc_offset_seconds);
  const offset = suppliedOffset !== null && Math.abs(suppliedOffset) <= 86400 ? suppliedOffset : null;
  const today = localDate(observedAt, timezone);
  const weeklyForecast: DailyForecast[] = Array.from({ length: 7 }, (_, i) => {
    const stamp = unixTime(dates[i]);
    const date = stamp !== null && offset !== null ? new Date((stamp + offset) * 1000).toISOString().slice(0, 10) : new Date(Date.parse(`${today}T12:00:00Z`) + i * 86400000).toISOString().slice(0, 10);
    const low = stamp === null ? null : temperature(numberAt(daily, 'temperature_2m_min', i), dailyUnits.temperature_2m_min);
    const high = stamp === null ? null : temperature(numberAt(daily, 'temperature_2m_max', i), dailyUnits.temperature_2m_max);
    const validRange = low === null || high === null || low <= high;
    return { date, day: date === today ? 'Today' : new Intl.DateTimeFormat('en-US', { weekday: 'short', timeZone: 'UTC' }).format(new Date(`${date}T12:00:00Z`)), low: validRange ? low : null, high: validRange ? high : null, conditionType: mapWeatherCode(stamp === null ? null : numberAt(daily, 'weather_code', i)).conditionType, sunrise: unixTime(numberAt(daily, 'sunrise', i)), sunset: unixTime(numberAt(daily, 'sunset', i)), uvIndex: numberAt(daily, 'uv_index_max', i) };
  });
  const condition = mapWeatherCode(current.weather_code, current.is_day === 1 ? true : current.is_day === 0 ? false : null);
  return { ...condition, timezone, observedAt, temperature: temperature(current.temperature_2m, currentUnits.temperature_2m), high: weeklyForecast[0].high, low: weeklyForecast[0].low, feelsLike: temperature(current.apparent_temperature, currentUnits.apparent_temperature), humidity: bounded(finite(current.relative_humidity_2m), 0, 100), precipitation: finite(current.precipitation), windSpeed: finite(current.wind_speed_10m), units: { windSpeed: typeof currentUnits.wind_speed_10m === 'string' ? currentUnits.wind_speed_10m : '', precipitation: typeof currentUnits.precipitation === 'string' ? currentUnits.precipitation : '' }, summary: `${condition.condition}. Hourly forecast in local time.`, hourlyForecast, weeklyForecast };
}
export function visibleHourly(weather: WeatherLocation, now = Date.now()): HourlyForecast[] {
  const hour = Math.floor(now / 3600000) * 3600;
  const rows = weather.hourlyForecast.filter(row => row.time !== null && row.time >= hour).slice(0, 24);
  return Array.from({ length: 24 }, (_, i) => rows[i] ?? { time: null, hour: '—', temperature: null, conditionType: 'unknown', humidity: null, precipitationProbability: null });
}
