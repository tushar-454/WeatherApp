import type { Location } from '../types/weather.ts';

// One-time migration metadata, verified against Open-Meteo geocoding. No weather values.
export const legacyLocations: Record<string, Location> = {
  "cupertino": {
    "name": "Cupertino",
    "country": "United States",
    "latitude": 37.323,
    "longitude": -122.03218,
    "timezone": "America/Los_Angeles",
    "admin1": "California",
    "id": "5341145",
    "countryCode": "US"
  },
  "los-angeles": {
    "name": "Los Angeles",
    "country": "United States",
    "latitude": 34.05223,
    "longitude": -118.24368,
    "timezone": "America/Los_Angeles",
    "admin1": "California",
    "id": "5368361",
    "countryCode": "US"
  },
  "san-francisco": {
    "name": "San Francisco",
    "country": "United States",
    "latitude": 37.77493,
    "longitude": -122.41942,
    "timezone": "America/Los_Angeles",
    "admin1": "California",
    "id": "5391959",
    "countryCode": "US"
  },
  "san-diego": {
    "name": "San Diego",
    "country": "United States",
    "latitude": 32.71571,
    "longitude": -117.16472,
    "timezone": "America/Los_Angeles",
    "admin1": "California",
    "id": "5391811",
    "countryCode": "US"
  },
  "new-york": {
    "name": "New York",
    "country": "United States",
    "latitude": 40.71427,
    "longitude": -74.00597,
    "timezone": "America/New_York",
    "admin1": "New York",
    "id": "5128581",
    "countryCode": "US"
  },
  "tokyo": {
    "name": "Tokyo",
    "country": "Japan",
    "latitude": 35.6895,
    "longitude": 139.69171,
    "timezone": "Asia/Tokyo",
    "admin1": "Tokyo",
    "id": "1850147",
    "countryCode": "JP"
  },
  "london": {
    "name": "London",
    "country": "United Kingdom",
    "latitude": 51.50853,
    "longitude": -0.12574,
    "timezone": "Europe/London",
    "admin1": "England",
    "id": "2643743",
    "countryCode": "GB"
  },
  "dhaka": {
    "name": "Dhaka",
    "country": "Bangladesh",
    "latitude": 23.7104,
    "longitude": 90.40744,
    "timezone": "Asia/Dhaka",
    "admin1": "Dhaka Division",
    "id": "1185241",
    "countryCode": "BD"
  },
  "chittagong": {
    "name": "Chittagong",
    "country": "Bangladesh",
    "latitude": 22.3384,
    "longitude": 91.83168,
    "timezone": "Asia/Dhaka",
    "admin1": "Chittagong",
    "id": "1205733",
    "countryCode": "BD"
  },
  "new-delhi": {
    "name": "New Delhi",
    "country": "India",
    "latitude": 28.62137,
    "longitude": 77.2148,
    "timezone": "Asia/Kolkata",
    "admin1": "National Capital Territory of Delhi",
    "id": "1261481",
    "countryCode": "IN"
  },
  "mumbai": {
    "name": "Mumbai",
    "country": "India",
    "latitude": 19.07283,
    "longitude": 72.88261,
    "timezone": "Asia/Kolkata",
    "admin1": "Maharashtra",
    "id": "1275339",
    "countryCode": "IN"
  },
  "singapore": {
    "name": "Singapore",
    "country": "Singapore",
    "latitude": 1.28967,
    "longitude": 103.85007,
    "timezone": "Asia/Singapore",
    "id": "1880252",
    "countryCode": "SG"
  },
  "dubai": {
    "name": "Dubai",
    "country": "United Arab Emirates",
    "latitude": 25.07725,
    "longitude": 55.30927,
    "timezone": "Asia/Dubai",
    "admin1": "Dubai",
    "id": "292223",
    "countryCode": "AE"
  },
  "paris": {
    "name": "Paris",
    "country": "France",
    "latitude": 48.85341,
    "longitude": 2.3488,
    "timezone": "Europe/Paris",
    "admin1": "\u00cele-de-France Region",
    "id": "2988507",
    "countryCode": "FR"
  },
  "berlin": {
    "name": "Berlin",
    "country": "Germany",
    "latitude": 52.52437,
    "longitude": 13.41053,
    "timezone": "Europe/Berlin",
    "admin1": "State of Berlin",
    "id": "2950159",
    "countryCode": "DE"
  },
  "sydney": {
    "name": "Sydney",
    "country": "Australia",
    "latitude": -33.86785,
    "longitude": 151.20732,
    "timezone": "Australia/Sydney",
    "admin1": "New South Wales",
    "id": "2147714",
    "countryCode": "AU"
  },
  "toronto": {
    "name": "Toronto",
    "country": "Canada",
    "latitude": 43.70643,
    "longitude": -79.39864,
    "timezone": "America/Toronto",
    "admin1": "Ontario",
    "id": "6167865",
    "countryCode": "CA"
  },
  "seoul": {
    "name": "Seoul",
    "country": "South Korea",
    "latitude": 37.566,
    "longitude": 126.9784,
    "timezone": "Asia/Seoul",
    "admin1": "Seoul",
    "id": "1835848",
    "countryCode": "KR"
  },
  "bangkok": {
    "name": "Bangkok",
    "country": "Thailand",
    "latitude": 13.75398,
    "longitude": 100.50144,
    "timezone": "Asia/Bangkok",
    "admin1": "Bangkok",
    "id": "1609350",
    "countryCode": "TH"
  },
  "rome": {
    "name": "Rome",
    "country": "Italy",
    "latitude": 41.89193,
    "longitude": 12.51133,
    "timezone": "Europe/Rome",
    "admin1": "Lazio",
    "id": "3169070",
    "countryCode": "IT"
  },
  "amsterdam": {
    "name": "Amsterdam",
    "country": "The Netherlands",
    "latitude": 52.37403,
    "longitude": 4.88969,
    "timezone": "Europe/Amsterdam",
    "admin1": "North Holland",
    "id": "2759794",
    "countryCode": "NL"
  },
  "madrid": {
    "name": "Madrid",
    "country": "Spain",
    "latitude": 40.4165,
    "longitude": -3.70256,
    "timezone": "Europe/Madrid",
    "admin1": "Madrid",
    "id": "3117735",
    "countryCode": "ES"
  }
};
