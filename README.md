# Weather

A two-screen Apple Weather-inspired Expo prototype. Uses the existing Expo SDK 58, React Native 0.88, Expo Router, and NativeWind 5 / Tailwind 4 configuration. Weather is deterministic local mock data, in Fahrenheit; no location permissions or weather services are used.

## Run

```sh
npm install
npx expo start
```

Open with an SDK-compatible Expo Go client, or use `npm run web` for a browser preview.

## Structure

- `src/app/index.tsx`: weather locations and search, with a keyboard-aware bottom input.
- `src/app/weather/[id].tsx`: scrollable details, hourly and ten-day forecasts, and invalid-ID fallback.
- `src/app/_layout.tsx`: native stack with custom headers, back gestures, and the locations route as the deep-link anchor.
- `src/data/weather.ts`: typed `defaultLocations` (7) and distinct `searchableLocations` (15), shared ID lookup, and normalized city/country/airport search.
- `src/utils/weather.ts`: temperature formatting and proportional forecast range calculations.
- `src/components/`: shared cards, condition icons, sky backgrounds, search input, and forecast panels.
- `assets/images/weather-sky.webp`: locally bundled generated sky texture (about 34 KB); condition-based overlays and crops provide atmospheric variants.
- `tests/weather.test.mjs`: focused search, lookup, dataset consistency, temperature formatting, and range geometry tests.

Navigation passes only the location ID. Both datasets use the same card and details components. The home screen stays mounted in the stack, preserving its search input when returning. Clearing the query restores the home list; queries never modify it.

## Checks

```sh
npx tsc --noEmit
npx expo lint
npm test
npx expo install --check
npx expo-doctor
```

`npm test` uses Node's built-in test API and TypeScript stripping (Node 22.18+ or Node 24); no test framework is required. Start Expo once after adding routes to refresh its generated route types before running TypeScript.

The only added runtime packages are `expo-linear-gradient` (sky and temperature gradients) and `@expo/vector-icons` (cross-platform interface/weather icons), installed with `npx expo install`.

Native device validation is still required for iOS/Android keyboard, safe area, and gesture behavior. Browser testing does not verify those native features. This prototype intentionally has no live weather, persistence, location services, settings, or additional screens.
