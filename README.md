# Weather

Apple Weather-inspired Expo SDK 58 / React Native 0.88 app with live Open-Meteo weather and worldwide geocoding. The existing Expo Router navigation, NativeWind styling, sky assets, keyboard-aware search, and shared persistent Favorites are retained. No runtime dependencies were added.

## Local setup

Requires Node 24 (the tests use Node's TypeScript support and test isolation option).

```sh
npm install
cp .env.example .env.local
npx expo start
```

The exact public configuration is:

```dotenv
EXPO_PUBLIC_WEATHER_API_URL=https://api.open-meteo.com/v1/forecast
EXPO_PUBLIC_GEOCODING_API_URL=https://geocoding-api.open-meteo.com/v1/search
```

`.gitignore` already ignores `.env*.local`, including `.env.local` and development/production local overrides. `.env.example` is the shareable template. Do not commit local overrides or credentials. Both endpoints are **public configuration embedded in the JavaScript bundle and readable by APK users**, not secrets. No API key is required.

`src/config/api.ts` uses Expo's supported static `process.env.EXPO_PUBLIC_...` access. It validates the HTTPS protocol, official Open-Meteo host, and endpoint path before each service request. Missing or incorrect configuration produces a retryable screen with a clear configuration message instead of silently using dummy data. After changing bundle configuration, fully reload development clients; rebuild an installed APK.

## Android APK and EAS cloud environments

This repository previously had no `eas.json`, EAS project association, or declared Android package ID. The new `eas.json` adds:

| Build profile | Cloud environment | Artifact |
| --- | --- | --- |
| `preview` | `preview` | Internal standalone release APK |
| `production` | `production` | Production Android App Bundle (EAS default) |

There is no development-client dependency. A preview APK embeds its JS and works without Metro. `app.json` explicitly declares `android.permission.INTERNET`; API requests use HTTPS. Native directories remain generated through Expo CNG. No signing settings or existing identifiers were changed.

First log in and associate **your intended existing EAS project**, or create one if this is a new application:

```sh
npx eas-cli@latest login
npx eas-cli@latest init
```

There is currently no `android.package` in app.json. On first build, supply the application's intended package identifier when EAS prompts (or set the existing identifier in app.json beforehand). Keep an existing app's identifier and signing credentials. EAS project/identifier setup is an owner action; this integration does not invent them.

Configure both public endpoints in **each** environment used by the build profiles. These current EAS CLI commands create or update the variables:

```sh
npx eas-cli@latest env:set --environment preview --name EXPO_PUBLIC_WEATHER_API_URL --value https://api.open-meteo.com/v1/forecast --visibility plaintext
npx eas-cli@latest env:set --environment preview --name EXPO_PUBLIC_GEOCODING_API_URL --value https://geocoding-api.open-meteo.com/v1/search --visibility plaintext
npx eas-cli@latest env:set --environment production --name EXPO_PUBLIC_WEATHER_API_URL --value https://api.open-meteo.com/v1/forecast --visibility plaintext
npx eas-cli@latest env:set --environment production --name EXPO_PUBLIC_GEOCODING_API_URL --value https://geocoding-api.open-meteo.com/v1/search --visibility plaintext
npx eas-cli@latest env:list --environment preview
npx eas-cli@latest env:list --environment production
```

Then build an APK:

```sh
npx eas-cli@latest build --platform android --profile preview
```

For the production store bundle:

```sh
npx eas-cli@latest build --platform android --profile production
```

The explicit profile `environment` selects cloud values during JS bundling. Git-ignored `.env.local` is not uploaded or required by cloud builds. Cloud variables have **not** been configured by this task because the repository is not associated with an EAS project. Run the setup above before building. No cloud build, submission, publication, or credential upload was triggered.

For local Expo/Gradle builds, supply the values in the bundling process. Either use the ignored `.env.local` above or pull the selected public environment:

```sh
npx eas-cli@latest env:pull --environment preview --path .env.local
npx expo run:android --variant release
```

Alternatively, export both `EXPO_PUBLIC_...` variables in the shell/CI process invoking Expo or generated Gradle builds. They must be present **when Metro creates the JS bundle**, not supplied at app runtime. A local release requires the Android SDK; a local EAS build also requires the appropriate native build tooling. Do not hand-edit generated `android/` or `ios/` files.

The release-bundle check used no local dotenv files:

```sh
EXPO_NO_DOTENV=1 EXPO_PUBLIC_WEATHER_API_URL=https://api.open-meteo.com/v1/forecast EXPO_PUBLIC_GEOCODING_API_URL=https://geocoding-api.open-meteo.com/v1/search npx expo export --platform android --no-bytecode --output-dir /tmp/weather-android
```

Both endpoints were found as literal strings in the resulting Android JS bundle, with no remaining `process.env.EXPO_PUBLIC_...` references. `--no-bytecode` is only used to inspect JS for this check; EAS builds retain their normal Hermes configuration. This verifies bundling, **not** standalone APK runtime operation.

## Live data and navigation

- Search waits 400 ms after the last keystroke, cancels superseded requests, and checks request identity so a late response cannot overwrite a newer query. Empty/single-character queries make no requests. Open-Meteo supports exact two-character matches and broader matching from three characters. Search results show city plus available administrative areas/country, without invented weather. Forecasts are fetched on selection, not for every search result.
- Small metadata parameters (ID, name, coordinates, country, administrative areas, timezone) make the existing `/weather/[id]` route restart-safe. Saved Favorites also resolve ID-only routes. An unknown numeric ID uses Open-Meteo's documented `/v1/get` endpoint. Legacy slug links use migration metadata. Invalid links keep the details structure and show an inline error/retry.
- Weather requests include the requested current measurements, hourly temperature/humidity/precipitation probability/weather codes, and seven daily high/low/code/sunrise/sunset/UV records. Hourly `is_day` is also requested for correct night icons. Units are Fahrenheit, mph, and inches; the mapper reads response units and never treats missing numbers as zero. Missing measurements display `—`.
- Requests use `timezone=auto` and `timeformat=unixtime`. IANA timezone formatting gives location-local hourly times across DST. Daily dates use the API's returned offset to preserve daily boundaries. Hourly display starts at the current/next forecast hour; seven daily rows and safe proportional range bars handle incomplete arrays. Current conditions come from the API's current object.
- Clear, partly cloudy (including night), cloudy, fog, rain/drizzle/freezing rain, snow, and thunderstorms reuse the existing icons and atmospheric backgrounds. Unknown weather codes show an unavailable condition.

## Favorites and caching

- Shared Favorites update immediately, deduplicate by real geocoding ID, retain insertion order, and serialize AsyncStorage writes. The heart remains usable during weather loading and errors. Failed reads block mutations to protect existing data; failed writes keep UI state and offer retry.
- Favorites storage is `weather.favoriteLocations.v2`: versioned location metadata and unresolved legacy IDs, without forecasts. Known entries in `weather.favoriteLocationIds.v1` migrate using Open-Meteo-verified metadata for all 22 old locations. The original v1 value is untouched as a recovery backup. Unknown legacy IDs remain stored and a notice asks the user to search and re-add them. Corrupt v2 records produce a recoverable load error and are not overwritten or reset; manual recovery may be necessary if the underlying record cannot be repaired.
- After restoring Favorites on each cold app start, the provider requests fresh weather in saved order. There are at most three active weather requests, including details requests. Failures are independent. Home and details share the same cache key (ID, coordinates, and units/schema), and in-flight requests are deduplicated.
- Weather is fresh for 15 minutes. Cached weather renders immediately while stale data revalidates; opening details within freshness does not refetch. Startup and pull-to-refresh deliberately force revalidation. Errors retain cached weather with a saved/offline notice. There is no automatic unlimited retry loop: transient HTTP/network/timeout errors get one retry after 600 ms; requests time out after 12 seconds per attempt. Permanent HTTP errors and malformed payloads are not retried automatically.
- Forecast cache `weather.forecasts.v1` is separate, schema-validated, and persisted with batched writes. It retains the newest 50 locations for at most seven days. Corrupt/expired/future cache entries are ignored. Search has a bounded in-memory 24-hour cache (100 queries). Shared weather requests can complete after a screen unmounts to serve another screen or populate the cache; search and metadata lookup are cancelled on unmount. The weather service accepts AbortSignal for direct consumers.
- Home and details both support pull-to-refresh without clearing data. Local clocks and visible hours update every minute while mounted. Offline cache content remains explicitly marked as saved.

## Stable UI

Favorite loading/error/live cards all reserve the existing 112 px height, 20 px rounding, and 12 px spacing. Location-only search cards use the same dimensions. Existing search rows remain visible and disabled while the next query loads, and the query input remains mounted in the original keyboard-aware container. A fixed feedback slot prevents status messages moving the input.

Details always mount the same temperature header, 174 px hourly panel, seven 51 px daily rows, and 146 px information tiles. Skeletons replace values within those dimensions; errors retain the panels and expose retry inside a reserved header slot. Static palette-matched skeletons need no animations and respect reduced-motion preferences. Cached-data replacement keeps parent geometry. The Favorites restoration state shows card skeletons and never flashes the empty-state message; the number of saved cards becomes known only after AsyncStorage resolves.

## Validation

```sh
npx tsc --noEmit
npx expo lint
npm test
npx expo install --check
npx expo export --platform web --output-dir /tmp/weather-web
```

The 26 focused Node tests cover geocoding success/empty/malformed/HTTP errors/cancellation/out-of-order responses, response mapping/units/timezones/DST/missing values/weather codes, Favorites migration/persistence/order/rapid toggles/recovery, and cache freshness/background refresh/deduplication/concurrency/offline restoration/bounds. Tests use deterministic fixtures only; application code has no dummy weather data.

Live smoke validation exercised actual Open-Meteo search, ID lookup, and forecast services. Production web and Android JS exports passed. See `tests/ui-weather.cjs` for optional browser interaction checks using an installed Playwright package; no test browser dependency is added to the app.

Browser checks passed at a 390 × 844 viewport: unchanged search-container position; 112 px search/favorite cards; identical skeleton/live header, hourly, weekly and info-panel geometry; heart toggles during loading and failed requests; cache reuse; offline and no-cache restarts; newest-query results; and ID-only deep links. No browser page errors or unexpected console errors occurred. The card retry action refreshes in place without navigating or clearing cached measurements. Screenshots are saved by the optional browser test.

To repeat them, start `npx expo start --web --port 8087 --offline`, then run (use your existing Playwright/browser paths):

```sh
PLAYWRIGHT_MODULE=/absolute/path/to/playwright BROWSER_EXECUTABLE_PATH=/absolute/path/to/chromium node tests/ui-weather.cjs
```

If Playwright is normally resolvable and its bundled browser is installed, `node tests/ui-weather.cjs` works without these overrides. `WEATHER_UI_URL` and `WEATHER_UI_ARTIFACT_DIR` optionally select a different server and screenshot directory.

Native keyboard/safe-area behavior and standalone APK runtime behavior still require device validation. The existing local Android emulator could not start because the current user lacks KVM access. A successful typecheck or bundle export does not establish that an APK was built or installed.

## Changed files

- New configuration/build files: `.env.example`, ignored `.env.local`, `eas.json`; Android internet permission in `app.json`.
- New data layer: `src/config/api.ts`, `src/types/weather.ts`, `src/services/{validation,http,geocoding,weather,weatherMapper,weatherCache,locationSearch,locationRoute}.ts`.
- New hooks: `src/hooks/{useWeather,useLocationSearch,useNow}.ts`; migration-only catalog `src/data/legacyLocations.ts`. Removed `src/data/weather.ts` and all mock forecasts/search data.
- Updated screens: `src/app/index.tsx`, `src/app/weather/[id].tsx`; shared Favorites state/provider and weather formatting utilities.
- Updated existing weather components; added `LocationSearchCard.tsx` and `WeatherSkeleton.tsx`. Existing sky assets and root route layout are retained.
- Updated `package.json` test command and `tsconfig.json` for explicit TypeScript imports used by Node tests; updated/expanded tests and this README.

Official references: [Expo SDK 58](https://docs.expo.dev/versions/v58.0.0/), [Expo public environment variables](https://docs.expo.dev/guides/environment-variables/), [EAS environments](https://docs.expo.dev/eas/environment-variables/), [APK profiles](https://docs.expo.dev/build-reference/apk/), [Open-Meteo forecast](https://open-meteo.com/en/docs), [geocoding and ID lookup](https://open-meteo.com/en/docs/geocoding-api). Open-Meteo's public endpoints have usage limits and non-commercial terms; review the provider's terms before commercial distribution.
