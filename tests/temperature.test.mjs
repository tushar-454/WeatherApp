import assert from 'node:assert/strict';
import { test } from 'node:test';
import { formatTemperature, temperatureNumber } from '../src/utils/temperature.ts';
import { createTemperatureUnitStore, TEMPERATURE_UNIT_STORAGE_KEY } from '../src/state/temperatureUnit.ts';
import { createWeatherCache, weatherKey, WEATHER_CACHE_KEY } from '../src/services/weatherCache.ts';
import { mapWeatherResponse } from '../src/services/weatherMapper.ts';
import { getForecastBounds, getTemperatureRange } from '../src/utils/weather.ts';
import { dhaka, forecast, memory, instant, deferred } from './fixtures/weather.mjs';

test('Celsius is the default; conversion rounds only for display and handles missing and negative values', () => {
  assert.equal(formatTemperature(28), '28°C');
  assert.equal(formatTemperature(28, 'fahrenheit'), '82°F');
  assert.equal(formatTemperature(0, 'fahrenheit'), '32°F');
  assert.equal(formatTemperature(-40, 'fahrenheit'), '-40°F');
  assert.equal(temperatureNumber(-0.1), '0');
  for (const value of [null, undefined, NaN, Infinity]) assert.equal(formatTemperature(value), '—');
});

test('preference hydration, immediate updates, ordered writes and restart', async () => {
  const storage = memory(); const store = createTemperatureUnitStore(storage);
  assert.equal(store.getSnapshot().ready, false);
  await store.load(); assert.equal(store.getSnapshot().unit, 'celsius');
  store.setUnit('fahrenheit'); assert.equal(store.getSnapshot().unit, 'fahrenheit');
  store.setUnit('celsius'); store.setUnit('fahrenheit'); await store.flush();
  assert.equal(storage.values.get(TEMPERATURE_UNIT_STORAGE_KEY), 'fahrenheit');
  const restarted = createTemperatureUnitStore(storage); await restarted.load();
  assert.equal(restarted.getSnapshot().unit, 'fahrenheit');
  assert.equal(restarted.getSnapshot().ready, true);
});

test('saved Fahrenheit is only ready after hydration; invalid or unavailable preferences fall back safely', async () => {
  const gate = deferred(); const storage = memory(); storage.getItem = () => gate.promise;
  const store = createTemperatureUnitStore(storage); const loading = store.load();
  assert.equal(store.getSnapshot().ready, false); store.setUnit('celsius');
  gate.resolve('fahrenheit'); await loading; assert.equal(store.getSnapshot().unit, 'fahrenheit');
  assert.equal(storage.writes.length, 0);
  for (const saved of ['bad', '"fahrenheit"', null]) {
    const invalid = createTemperatureUnitStore(memory({ [TEMPERATURE_UNIT_STORAGE_KEY]: saved }));
    await invalid.load(); assert.equal(invalid.getSnapshot().unit, 'celsius');
  }
  const failed = createTemperatureUnitStore({ getItem: async () => { throw Error('offline'); }, setItem: async () => { throw Error('full'); } });
  await failed.load(); failed.setUnit('fahrenheit'); await failed.flush();
  assert.equal(failed.getSnapshot().unit, 'fahrenheit'); assert.equal(failed.getSnapshot().saveError, true);
});

test('unit switching preserves weather identity, Celsius values, range proportions and request count', async () => {
  const storage = memory(); let requests = 0;
  const cache = createWeatherCache(storage, async () => { requests++; return mapWeatherResponse(forecast()); }, () => instant);
  await cache.ensure(dhaka); const original = cache.getSnapshot(dhaka).data;
  const serialized = JSON.stringify(original);
  const { min, max } = getForecastBounds(original.weeklyForecast);
  const range = getTemperatureRange(original.low, original.high, min, max);
  const store = createTemperatureUnitStore(storage); await store.load();
  for (const unit of ['fahrenheit', 'celsius', 'fahrenheit']) {
    store.setUnit(unit);
    assert.equal(formatTemperature(original.temperature, unit), unit === 'fahrenheit' ? '82°F' : '28°C');
    assert.equal(cache.getSnapshot(dhaka).data, original);
    assert.deepEqual(getTemperatureRange(original.low, original.high, min, max), range);
  }
  await store.flush(); await cache.ensure(dhaka);
  assert.equal(requests, 1); assert.equal(JSON.stringify(original), serialized);
  assert.match(weatherKey(dhaka), /:C-mph-inch-v1$/); await cache.flush();
});

test('legacy Fahrenheit cache migrates all temperatures once and survives offline restart', async () => {
  const c = mapWeatherResponse(forecast()); const f = n => n === null ? null : n * 9 / 5 + 32;
  const legacy = { ...c, temperature: f(c.temperature), feelsLike: f(c.feelsLike), high: f(c.high), low: f(c.low),
    hourlyForecast: c.hourlyForecast.map(row => ({ ...row, temperature: f(row.temperature) })),
    weeklyForecast: c.weeklyForecast.map(row => ({ ...row, low: f(row.low), high: f(row.high) })) };
  const raw = JSON.stringify({ version: 1, records: [{ key: weatherKey(dhaka).replace(':C-', ':F-'), data: legacy, updatedAt: instant }] });
  const storage = memory({ [WEATHER_CACHE_KEY]: raw }); let calls = 0;
  const request = async () => { calls++; throw Error('offline'); };
  const cache = createWeatherCache(storage, request, () => instant); await cache.ensure(dhaka);
  const migrated = cache.getSnapshot(dhaka).data;
  for (const key of ['temperature', 'feelsLike', 'high', 'low']) assert.ok(Math.abs(migrated[key] - c[key]) < 1e-10);
  assert.ok(Math.abs(migrated.hourlyForecast[0].temperature - 27) < 1e-10);
  assert.ok(Math.abs(migrated.weeklyForecast[0].low - 20) < 1e-10);
  assert.equal(calls, 0); assert.equal(storage.values.get(WEATHER_CACHE_KEY), raw);
  await cache.flush(); const restarted = createWeatherCache(storage, request, () => instant);
  await restarted.ensure(dhaka); assert.equal(restarted.getSnapshot(dhaka).data.temperature, migrated.temperature);
  assert.equal(calls, 0); await restarted.flush();
});
