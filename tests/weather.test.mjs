import assert from 'node:assert/strict';
import { test } from 'node:test';
import { defaultLocations, searchableLocations, getWeatherLocationById, searchLocations } from '../src/data/weather.ts';
import { formatTemperature, getForecastBounds, getTemperatureRange } from '../src/utils/weather.ts';

test('home and search datasets have globally unique IDs and complete, consistent forecasts', () => {
  const locations = [...defaultLocations, ...searchableLocations];
  assert.equal(new Set(locations.map(item => item.id)).size, locations.length);
  assert.equal(defaultLocations.length, 7);
  assert.equal(searchableLocations.length, 15);
  for (const item of locations) {
    assert.equal(getWeatherLocationById(item.id), item);
    assert.equal(item.hourlyForecast.length, 24);
    assert.equal(item.weeklyForecast.length, 10);
    assert.equal(item.hourlyForecast[0].temperature, item.temperature);
    assert.equal(item.weeklyForecast[0].high, item.high);
    assert.equal(item.weeklyForecast[0].low, item.low);
    assert.ok(item.weeklyForecast.every(day => day.low <= day.high));
  }
});

test('search trims whitespace, ignores case, searches only the separate catalog, and matches airports', () => {
  assert.equal(searchLocations(''), defaultLocations);
  assert.equal(searchLocations('   '), defaultLocations);
  assert.deepEqual(searchLocations('  DhA ').map(item => item.id), ['dhaka']);
  assert.deepEqual(searchLocations('par').map(item => item.id), ['paris']);
  assert.deepEqual(searchLocations('CDG').map(item => item.id), ['paris']);
  assert.deepEqual(searchLocations('Bangladesh').map(item => item.id), ['dhaka', 'chittagong']);
  assert.deepEqual(searchLocations('cupertino'), []);
  assert.deepEqual(searchLocations('unknown city'), []);
});

test('unknown or missing IDs return undefined', () => {
  assert.equal(getWeatherLocationById('unknown'), undefined);
  assert.equal(getWeatherLocationById(''), undefined);
});

test('temperature formatting defaults to Fahrenheit and supports future Celsius display', () => {
  assert.equal(formatTemperature(67), '67°');
  assert.equal(formatTemperature(32, 'C'), '0°');
  assert.equal(formatTemperature(-4, 'C'), '-20°');
});

test('range positions use shared extremes and remain bounded for edge cases', () => {
  assert.deepEqual(getForecastBounds([{ low: 40, high: 60 }, { low: 50, high: 80 }]), { min: 40, max: 80 });
  assert.deepEqual(getTemperatureRange(50, 70, 40, 80), { left: 0.25, width: 0.5 });
  assert.deepEqual(getTemperatureRange(40, 80, 40, 80), { left: 0, width: 1 });
  assert.deepEqual(getTemperatureRange(30, 90, 40, 80), { left: 0, width: 1 });
  assert.deepEqual(getTemperatureRange(50, 50, 50, 50), { left: 0, width: 1 });
  assert.deepEqual(getForecastBounds([]), { min: 0, max: 0 });
  for (const location of [...defaultLocations, ...searchableLocations]) {
    const { min, max } = getForecastBounds(location.weeklyForecast);
    for (const day of location.weeklyForecast) {
      const range = getTemperatureRange(day.low, day.high, min, max);
      assert.ok(range.width > 0 && range.left >= 0 && range.left + range.width <= 1.000001);
    }
  }
});
