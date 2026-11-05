export type WeatherCondition = 'sunny' | 'partly-cloudy' | 'cloudy' | 'rain' | 'clear';
export type BackgroundType = 'day' | 'haze' | 'night' | 'rain';
export type HourlyForecast = { hour: string; temperature: number; conditionType: WeatherCondition };
export type DailyForecast = { day: string; low: number; high: number; conditionType: WeatherCondition };
export type WeatherLocation = {
  id: string; city: string; country: string; airportNames: string[]; localTime: string;
  temperature: number; high: number; low: number; condition: string;
  conditionType: WeatherCondition; feelsLike: number; humidity: number;
  backgroundType: BackgroundType; summary: string;
  hourlyForecast: HourlyForecast[]; weeklyForecast: DailyForecast[];
};

type Seed = [id: string, city: string, country: string, temperature: number, high: number, low: number, conditionType: WeatherCondition, backgroundType: BackgroundType, localTime: string, airport: string];
const conditions: Record<WeatherCondition, string> = { sunny: 'Sunny', 'partly-cloudy': 'Partly Cloudy', cloudy: 'Cloudy', rain: 'Rain', clear: 'Clear' };

// Deterministic prototype data. All temperatures are stored in Fahrenheit.
function makeLocation(seed: Seed): WeatherLocation {
  const [id, city, country, temperature, high, low, conditionType, backgroundType, localTime, airport] = seed;
  const startHour = Number(localTime.split(':')[0]) % 12 + (localTime.includes('PM') ? 12 : 0);
  return {
    id, city, country, temperature, high, low, conditionType, backgroundType, localTime,
    airportNames: [airport], condition: conditions[conditionType], feelsLike: temperature + (conditionType === 'rain' ? -2 : 1),
    humidity: conditionType === 'rain' ? 86 : conditionType === 'cloudy' ? 72 : 54,
    summary: conditionType === 'rain' ? 'Rain throughout the afternoon. Keep an umbrella nearby.' : conditionType === 'clear' ? 'Clear skies tonight. A quiet evening ahead.' : conditionType === 'cloudy' ? 'Cloudy conditions will continue through the afternoon.' : 'Sunny conditions expected through the afternoon.',
    hourlyForecast: Array.from({ length: 24 }, (_, i) => {
      const hour = (startHour + i) % 24;
      return {
        hour: i === 0 ? 'Now' : `${hour % 12 || 12}${hour >= 12 ? 'PM' : 'AM'}`,
        temperature: i === 0 ? temperature : Math.max(low, Math.min(high, Math.round(temperature + Math.sin(i / 3) * 8))),
        conditionType: i === 0 ? conditionType : hour < 6 || hour >= 19 ? (conditionType === 'rain' ? 'rain' : 'clear') : conditionType === 'partly-cloudy' && i % 3 ? 'sunny' : conditionType,
      };
    }),
    weeklyForecast: ['Today', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun', 'Mon', 'Tue', 'Wed', 'Thu'].map((day, i) => ({
      day, low: low + [0, 3, 3, 2, -1, -2, 1, 2, 0, -1][i], high: high + [0, -2, -1, 0, -3, -4, 1, 0, -2, 1][i],
      conditionType: i === 0 ? conditionType : i === 4 || i === 5 ? 'cloudy' : i % 3 === 1 ? 'partly-cloudy' : 'sunny',
    })),
  };
}

export const defaultLocations: WeatherLocation[] = ([
  ['cupertino', 'Cupertino', 'United States', 67, 88, 60, 'partly-cloudy', 'day', '9:41 AM', 'San Jose SJC'],
  ['los-angeles', 'Los Angeles', 'United States', 76, 82, 64, 'sunny', 'day', '9:41 AM', 'Los Angeles LAX'],
  ['san-francisco', 'San Francisco', 'United States', 61, 66, 55, 'cloudy', 'haze', '9:41 AM', 'San Francisco SFO'],
  ['san-diego', 'San Diego', 'United States', 72, 78, 63, 'partly-cloudy', 'day', '9:41 AM', 'San Diego SAN'],
  ['new-york', 'New York', 'United States', 85, 87, 67, 'sunny', 'haze', '12:41 PM', 'John F Kennedy JFK'],
  ['tokyo', 'Tokyo', 'Japan', 79, 86, 78, 'rain', 'rain', '1:41 AM', 'Haneda HND Narita NRT'],
  ['london', 'London', 'United Kingdom', 56, 61, 50, 'clear', 'night', '5:41 PM', 'Heathrow LHR'],
] satisfies Seed[]).map(makeLocation);

export const searchableLocations: WeatherLocation[] = ([
  ['dhaka', 'Dhaka', 'Bangladesh', 90, 94, 79, 'partly-cloudy', 'haze', '10:41 PM', 'Hazrat Shahjalal DAC'],
  ['chittagong', 'Chittagong', 'Bangladesh', 84, 89, 77, 'rain', 'rain', '10:41 PM', 'Shah Amanat CGP'],
  ['new-delhi', 'New Delhi', 'India', 93, 99, 81, 'sunny', 'haze', '10:11 PM', 'Indira Gandhi DEL'],
  ['mumbai', 'Mumbai', 'India', 80, 85, 78, 'cloudy', 'night', '10:11 PM', 'Chhatrapati Shivaji BOM'],
  ['singapore', 'Singapore', 'Singapore', 82, 88, 78, 'rain', 'rain', '12:41 AM', 'Changi SIN'],
  ['dubai', 'Dubai', 'United Arab Emirates', 95, 102, 84, 'clear', 'night', '8:41 PM', 'Dubai DXB'],
  ['paris', 'Paris', 'France', 64, 70, 55, 'partly-cloudy', 'day', '6:41 PM', 'Charles de Gaulle CDG'],
  ['berlin', 'Berlin', 'Germany', 59, 65, 51, 'cloudy', 'haze', '6:41 PM', 'Brandenburg BER'],
  ['sydney', 'Sydney', 'Australia', 62, 73, 58, 'clear', 'night', '3:41 AM', 'Kingsford Smith SYD'],
  ['toronto', 'Toronto', 'Canada', 58, 63, 48, 'cloudy', 'haze', '12:41 PM', 'Pearson YYZ'],
  ['seoul', 'Seoul', 'South Korea', 68, 75, 61, 'clear', 'night', '1:41 AM', 'Incheon ICN'],
  ['bangkok', 'Bangkok', 'Thailand', 86, 93, 79, 'rain', 'rain', '11:41 PM', 'Suvarnabhumi BKK'],
  ['rome', 'Rome', 'Italy', 73, 79, 60, 'sunny', 'day', '6:41 PM', 'Fiumicino FCO'],
  ['amsterdam', 'Amsterdam', 'Netherlands', 57, 62, 49, 'rain', 'rain', '6:41 PM', 'Schiphol AMS'],
  ['madrid', 'Madrid', 'Spain', 78, 84, 61, 'sunny', 'day', '6:41 PM', 'Barajas MAD'],
] satisfies Seed[]).map(makeLocation);

export function getWeatherLocationById(id: string): WeatherLocation | undefined {
  return [...defaultLocations, ...searchableLocations].find(location => location.id === id);
}

export function searchLocations(query: string): WeatherLocation[] {
  const term = query.trim().toLocaleLowerCase();
  return term ? searchableLocations.filter(location => [location.city, location.country, ...location.airportNames].some(value => value.toLocaleLowerCase().includes(term))) : defaultLocations;
}
