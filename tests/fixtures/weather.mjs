export const dhaka = { id: '1185241', name: 'Dhaka', country: 'Bangladesh', countryCode: 'BD', latitude: 23.7104, longitude: 90.40744, timezone: 'Asia/Dhaka' };
export const tokyo = { id: '1850147', name: 'Tokyo', country: 'Japan', latitude: 35.6895, longitude: 139.69171, timezone: 'Asia/Tokyo' };
export const paris = { id: '2988507', name: 'Paris', country: 'France', latitude: 48.85341, longitude: 2.3488, timezone: 'Europe/Paris' };
export const instant = Date.parse('2026-11-05T10:23:00Z');
export function forecast() {
  const day = Date.parse('2026-11-04T18:00:00Z') / 1000;
  return {
    timezone: 'Asia/Dhaka', utc_offset_seconds: 21600,
    current: { time: instant / 1000, temperature_2m: 81.2, relative_humidity_2m: 64, apparent_temperature: 85.1, is_day: 1, precipitation: 0.01, weather_code: 2, wind_speed_10m: 7.2 },
    current_units: { temperature_2m: '°F', apparent_temperature: '°F', wind_speed_10m: 'mp/h', precipitation: 'inch' },
    hourly_units: { temperature_2m: '°F' }, daily_units: { temperature_2m_max: '°F', temperature_2m_min: '°F' },
    hourly: { time: Array.from({ length: 168 }, (_, i) => day + i * 3600), temperature_2m: Array(168).fill(80), relative_humidity_2m: Array(168).fill(65), precipitation_probability: Array(168).fill(40), weather_code: Array(168).fill(2), is_day: Array.from({length:168}, (_,i) => i % 24 >= 6 && i % 24 < 18 ? 1 : 0) },
    daily: { time: Array.from({ length: 7 }, (_, i) => day + i * 86400), temperature_2m_max: [87,86,85,84,83,82,81], temperature_2m_min: [70,71,72,73,74,75,76], weather_code: [2,3,45,61,71,95,0], sunrise: Array.from({ length: 7 }, (_, i) => day + i * 86400 + 21600), sunset: Array.from({ length: 7 }, (_, i) => day + i * 86400 + 64800), uv_index_max: [3,4,5,6,7,8,9] }
  };
}
export function memory(initial = {}) {
  const values = new Map(Object.entries(initial));
  return { values, writes: [], async getItem(key) { return values.get(key) ?? null; }, async setItem(key, value) { this.writes.push([key,value]); values.set(key,value); } };
}
export function deferred() { let resolve, reject; const promise = new Promise((a,b) => { resolve=a; reject=b; }); return {promise,resolve,reject}; }
export const tick = () => new Promise(resolve => setTimeout(resolve, 10));
