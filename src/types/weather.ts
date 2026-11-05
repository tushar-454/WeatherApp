export type Location = {
  id: string; name: string; country: string; countryCode?: string;
  admin1?: string; admin2?: string; admin3?: string;
  latitude: number; longitude: number; timezone?: string;
};
export type WeatherCondition = 'sunny' | 'partly-cloudy' | 'partly-cloudy-night' | 'cloudy' | 'rain' | 'clear' | 'fog' | 'snow' | 'thunderstorm' | 'unknown';
export type BackgroundType = 'day' | 'haze' | 'night' | 'rain';
export type HourlyForecast = {
  time: number | null; hour: string; temperature: number | null; conditionType: WeatherCondition;
  humidity: number | null; precipitationProbability: number | null;
};
export type DailyForecast = {
  date: string; day: string; low: number | null; high: number | null; conditionType: WeatherCondition;
  sunrise: number | null; sunset: number | null; uvIndex: number | null;
};
// All temperature measurements are canonical Celsius.
export type WeatherLocation = {
  temperature: number | null; high: number | null; low: number | null; condition: string;
  conditionType: WeatherCondition; feelsLike: number | null; humidity: number | null;
  backgroundType: BackgroundType; summary: string; timezone: string; observedAt: number;
  precipitation: number | null; windSpeed: number | null;
  units: { windSpeed: string; precipitation: string };
  hourlyForecast: HourlyForecast[]; weeklyForecast: DailyForecast[];
};
export type Storage = { getItem(key: string): Promise<string | null>; setItem(key: string, value: string): Promise<unknown> };
