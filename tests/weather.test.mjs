import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mapWeatherResponse, mapWeatherCode, formatLocalTime, visibleHourly, localDate } from '../src/services/weatherMapper.ts';
import { buildWeatherUrl, fetchWeather } from '../src/services/weather.ts';
import { formatTemperature, getForecastBounds, getTemperatureRange } from '../src/utils/weather.ts';
import { weatherEndpoint, geocodingEndpoint, validateEndpoint } from '../src/config/api.ts';
import { dhaka, forecast, instant } from './fixtures/weather.mjs';
process.env.EXPO_PUBLIC_WEATHER_API_URL = 'https://api.open-meteo.com/v1/forecast';
process.env.EXPO_PUBLIC_GEOCODING_API_URL = 'https://geocoding-api.open-meteo.com/v1/search';
test('maps current, hourly, seven daily rows, requested measurements and units', () => {
  const mapped=mapWeatherResponse(forecast());
  assert.equal(mapped.temperature,28); assert.equal(mapped.feelsLike,30); assert.equal(mapped.humidity,64);
  assert.equal(mapped.high,31); assert.equal(mapped.low,20); assert.equal(mapped.timezone,'Asia/Dhaka');
  assert.equal(mapped.hourlyForecast.length,168); assert.equal(mapped.weeklyForecast.length,7);
  assert.equal(mapped.weeklyForecast[0].day,'Today'); assert.equal(mapped.weeklyForecast[1].day,'Fri');
  assert.equal(mapped.weeklyForecast[0].uvIndex,3); assert.equal(mapped.units.windSpeed,'mp/h'); assert.equal(mapped.units.precipitation,'inch');
  const hours=visibleHourly(mapped,instant); assert.equal(hours.length,24); assert.equal(hours[0].hour,'4PM'); assert.equal(hours[0].precipitationProbability,40);
});
test('all weather codes, including night, snow, fog, thunderstorm and unknown', () => {
  for (const [code,type] of [[0,'sunny'],[1,'sunny'],[2,'partly-cloudy'],[3,'cloudy'],[45,'fog'],[48,'fog'],[51,'rain'],[57,'rain'],[67,'rain'],[82,'rain'],[71,'snow'],[77,'snow'],[86,'snow'],[95,'thunderstorm'],[99,'thunderstorm'],[777,'unknown']]) assert.equal(mapWeatherCode(code).conditionType,type);
  assert.equal(mapWeatherCode(0,false).conditionType,'clear'); assert.equal(mapWeatherCode(2,false).conditionType,'partly-cloudy-night');
  assert.equal(mapWeatherCode(3,false).backgroundType,'night'); assert.equal(mapWeatherCode(null).condition,'Conditions unavailable');
});
test('missing arrays, null measurements and different array lengths never invent values', () => {
  const raw=forecast(); raw.hourly.temperature_2m=[null]; raw.hourly.weather_code=[]; raw.daily.temperature_2m_min=[null]; delete raw.current.apparent_temperature; delete raw.current.relative_humidity_2m;
  const mapped=mapWeatherResponse(raw); assert.equal(mapped.low,null); assert.equal(mapped.feelsLike,null); assert.equal(mapped.humidity,null);
  assert.equal(mapped.hourlyForecast[20].temperature,null); assert.equal(mapped.hourlyForecast[0].conditionType,'unknown'); assert.equal(mapped.weeklyForecast[1].low,null);
  delete raw.hourly; delete raw.daily; const missing=mapWeatherResponse(raw);
  assert.equal(missing.weeklyForecast.length,7); assert.equal(missing.high,null); assert.equal(visibleHourly(missing,instant)[0].temperature,null);
  for (const invalid of [null,[],{}, {current:{time:1},timezone:'invalid'}]) assert.throws(()=>mapWeatherResponse(invalid),/incomplete/);
});
test('temperatures respect response units and unknown units stay unavailable', () => {
  const raw=forecast(); raw.current.temperature_2m=20; raw.current_units.temperature_2m='°C';
  assert.equal(mapWeatherResponse(raw).temperature,20); delete raw.current_units.temperature_2m; assert.equal(mapWeatherResponse(raw).temperature,null);
});
test('timezone labels are independent of device timezone and account for DST transitions', () => {
  const time=Date.parse('2026-11-05T22:30:00Z')/1000;
  assert.equal(formatLocalTime(time,'Asia/Dhaka'),'4:30 AM'); assert.equal(localDate(time,'Asia/Tokyo'),'2026-11-06');
  assert.equal(formatLocalTime(Date.parse('2026-11-01T05:30:00Z')/1000,'America/New_York'),'1:30 AM');
  assert.equal(formatLocalTime(Date.parse('2026-11-01T06:30:00Z')/1000,'America/New_York'),'1:30 AM');
  const raw=forecast(); raw.timezone='America/New_York'; raw.utc_offset_seconds=-14400; raw.daily.time=Array.from({length:7},(_,i)=>Date.parse('2026-11-01T04:00:00Z')/1000+i*86400);
  assert.equal(mapWeatherResponse(raw).weeklyForecast[1].date,'2026-11-02');
});
test('request parameters are complete, HTTPS-only and coordinates are validated', () => {
  const url=new URL(buildWeatherUrl(dhaka)); assert.equal(url.searchParams.get('forecast_days'),'7'); assert.equal(url.searchParams.get('timezone'),'auto'); assert.equal(url.searchParams.get('timeformat'),'unixtime'); assert.equal(url.searchParams.get('temperature_unit'),'celsius');
  assert.match(url.searchParams.get('hourly'),/precipitation_probability/); assert.match(url.searchParams.get('current'),/apparent_temperature/);
  for (const coordinates of [{latitude:91,longitude:0},{latitude:0,longitude:181},{latitude:NaN,longitude:0}]) assert.throws(()=>buildWeatherUrl(coordinates),/coordinates/);
  assert.match(weatherEndpoint(),/^https:/); assert.match(geocodingEndpoint(),/^https:/);
  for (const endpoint of [undefined,'','http://api.open-meteo.com/v1/forecast','https://example.com/v1/forecast','https://user:pass@api.open-meteo.com/v1/forecast']) assert.throws(()=>validateEndpoint(endpoint,'TEST','api.open-meteo.com','/v1/forecast'),/TEST/);
});
test('weather service supports cancellation', async () => { const controller=new AbortController(); controller.abort(); await assert.rejects(fetchWeather(dhaka,controller.signal),{name:'AbortError'}); });
test('temperature formatting and range bars tolerate null, NaN and zero length ranges', () => {
  assert.equal(formatTemperature(28),'28°C'); assert.equal(formatTemperature(28,'fahrenheit'),'82°F'); assert.equal(formatTemperature(null),'—'); assert.equal(formatTemperature(NaN),'—');
  assert.deepEqual(getForecastBounds([{low:40,high:60},{low:null,high:80}]),{min:40,max:80});
  assert.deepEqual(getTemperatureRange(50,70,40,80),{left:.25,width:.5}); assert.deepEqual(getTemperatureRange(null,70,40,80),{left:0,width:0});
  assert.deepEqual(getTemperatureRange(50,50,50,50),{left:0,width:1}); assert.deepEqual(getForecastBounds([]),{min:0,max:0}); assert.deepEqual(getTemperatureRange(NaN,70,40,80),{left:0,width:0});
});
test('Fahrenheit API response is normalized to Celsius across current, feels-like, hourly and daily values', () => {
  const raw=forecast();
  raw.current.temperature_2m=68; raw.current.apparent_temperature=77;
  raw.current_units.temperature_2m='°F'; raw.current_units.apparent_temperature='°F';
  raw.hourly.temperature_2m=Array(168).fill(50); raw.hourly_units.temperature_2m='°F';
  raw.daily.temperature_2m_min=Array(7).fill(32); raw.daily.temperature_2m_max=Array(7).fill(86);
  raw.daily_units.temperature_2m_min='°F'; raw.daily_units.temperature_2m_max='°F';
  const mapped=mapWeatherResponse(raw);
  assert.equal(mapped.temperature,20); assert.equal(mapped.feelsLike,25);
  assert.equal(mapped.hourlyForecast[0].temperature,10); assert.equal(mapped.low,0); assert.equal(mapped.high,30);
});
