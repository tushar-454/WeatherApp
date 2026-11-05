// Expo statically embeds these public configuration values in release bundles.
export function validateEndpoint(value: string | undefined, name: string, host: string, path: string): string {
  if (!value?.trim()) throw new Error(`Missing ${name}. Configure the public API endpoint and rebuild the app.`);
  try {
    const url = new URL(value.trim());
    if (url.protocol !== 'https:' || url.hostname !== host || url.pathname !== path || url.username || url.password || url.port || url.search || url.hash) throw Error();
    return url.toString();
  } catch { throw new Error(`Invalid ${name}. Use https://${host}${path}.`); }
}
export function weatherEndpoint() {
  return validateEndpoint(process.env.EXPO_PUBLIC_WEATHER_API_URL, 'EXPO_PUBLIC_WEATHER_API_URL', 'api.open-meteo.com', '/v1/forecast');
}
export function geocodingEndpoint() {
  return validateEndpoint(process.env.EXPO_PUBLIC_GEOCODING_API_URL, 'EXPO_PUBLIC_GEOCODING_API_URL', 'geocoding-api.open-meteo.com', '/v1/search');
}
