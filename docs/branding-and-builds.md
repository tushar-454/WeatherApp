# Branding and installable test builds

## Identity and configuration

- Expo SDK 58, React Native 0.88.1. Existing app name/slug `WeatherApp`, scheme `weatherapp`, version `1.0.0`, and automatic system appearance are preserved.
- Existing EAS project: `ae91d66c-0607-46fc-b830-5be7efc1b972`, verified as `@imtushar454/WeatherApp`. No explicit owner was previously configured; no owner override was added.
- Android package and iOS bundle identifier: `com.tushar.weather`, explicitly supplied by the owner for this new application.
- Existing Expo Router plugin, experiments, web settings, Internet permission and predictive-back setting remain intact. No GPS permissions or new runtime dependencies were added. No version/update/signing settings were replaced.
- No native Android or iOS directories exist. Expo CNG applies these settings during EAS builds. Do not hand-create native folders. Icons and splash changes require a new binary, not just a JavaScript reload/update.

## Assets

| Path | Format and purpose |
| --- | --- |
| `assets/branding/icon.png` | 1024 × 1024 opaque square RGB PNG; main and iOS icon, without pre-rounded corners |
| `assets/branding/android-adaptive-foreground.png` | 1024 × 1024 transparent RGBA PNG, inset cloud-and-sun mark |
| `assets/branding/android-adaptive-background.png` | 1024 × 1024 opaque RGB PNG; smooth atmospheric blue gradient |
| `assets/branding/android-adaptive-monochrome.png` | 1024 × 1024 white mark with foreground alpha, for themed Android launchers |
| `assets/branding/splash-icon.png` | 1024 × 1024 transparent RGBA PNG; shared light/dark splash mark |
| `assets/branding/preview.png` | Static visual review sheet, not an actual device screenshot |
| `assets/branding/source/` | Generated source, finishing contour, gradient SVG and original generation prompt |

The single iOS/main icon and single light/dark splash mark avoid duplicate identical files. Existing unrelated assets, including the previous Expo Icon Composer source, are retained but no longer used as app branding. The web favicon remains unchanged.

The adaptive mark fits entirely inside Android's central safe circle (diameter 66/108 of the canvas), including its corners. The PNGs and small launcher previews were visually inspected, along with circular and rounded adaptive masks and light/dark splash compositions.

## Native splash and startup

The existing `expo-splash-screen` dependency (`~58.0.13`) is SDK-compatible and remains unchanged. Its existing plugin registration now uses `assets/branding/splash-icon.png`, `imageWidth: 160`, `resizeMode: contain`, light background `#1c3d5b` and dark background `#102D4E`. `expo.backgroundColor` is `#224966`, matching the existing root screen, and the existing light status-bar content remains intact.

The root layout calls `preventAutoHideAsync()` at module scope and sets a 400 ms fade. `AppStartup` renders navigation beneath the splash, waits for root layout and the existing local Favorites and temperature-unit stores, then hides the splash once. A Favorites read error also releases it so the existing recovery UI is reachable. Later retries do not unmount navigation. Cache hydration and weather requests continue independently; they never gate splash dismissal. Existing skeletons handle forecast loading. No fixed startup delay was introduced. Fade availability/timing varies by platform; SDK 58 documents the fade option specifically for iOS.

## Build commands and prerequisites

```sh
# Standalone Android APK, with bundled JS; no Expo Go or Metro required.
npx eas-cli@latest build --platform android --profile preview

# Register each test iPhone, then build a physical-device IPA.
npx eas-cli@latest device:create
npx eas-cli@latest build --platform ios --profile preview

# Optional simulator app. This artifact cannot install on physical iPhones.
npx eas-cli@latest build --platform ios --profile preview-simulator
```

`preview` keeps internal distribution, the `preview` EAS environment and Android `buildType: apk`; iOS now explicitly sets `simulator: false`. `preview-simulator` inherits that profile and sets `ios.simulator: true`. Existing `production` settings are preserved. No automatic store submission is configured.

Log in to an Expo account authorized for the existing project. This is a new app, so the first build may require initial signing setup. EAS uses managed remote credentials by default. Physical iPhone builds require paid Apple Developer Program membership, a distribution certificate and an Ad Hoc provisioning profile containing every test device's UDID. Only provisioned devices can install that IPA. Adding devices requires a new provisioning profile and build or a re-sign. Use EAS interactive credential flows; do not put Apple passwords, certificates or signing secrets in the repository. Simulator builds do not require device provisioning, but need a macOS iOS Simulator to run.

## Environment

Both existing public variables were verified in the linked EAS `preview` environment:

```dotenv
EXPO_PUBLIC_WEATHER_API_URL=https://api.open-meteo.com/v1/forecast
EXPO_PUBLIC_GEOCODING_API_URL=https://geocoding-api.open-meteo.com/v1/search
```

All test profiles select `preview`; production still selects `production`. No cloud variables or local environment files were changed. These endpoints are public configuration embedded during bundling, not secrets. `.env.local` stays ignored and is not required for cloud builds. Rebuild after changing bundled values. See the README for verification/setup commands if moving to another project.

## Validation and limits

Checks run: TypeScript, Expo lint, the 35 existing regression tests (weather, geocoding, persistence, cache and temperature units), online Expo dependency compatibility, Expo Doctor, public config resolution, native config-plugin introspection, EAS JSON schema/profile resolution, asset dimensions/alpha/safe-zone checks, and Android/iOS release JavaScript exports. Both exported bundles embed the expected public HTTPS endpoints. Native export logs contain existing NativeWind/CSS compatibility warnings; bundling succeeds. The export uses `--no-bytecode` only to inspect the JavaScript; EAS builds retain normal Hermes configuration.

No remote build, store submission, signing change or billable simulator session was started. No APK/IPA has been generated in this task. Native splash animation, Android 12+ launch behavior, device status bars and real-device persistence/offline operation must still be checked in signed release builds. Expo Go/development builds do not faithfully reproduce release splash appearance. On-device checks should include light/dark cold starts, opening Favorites, toggling temperature units, restarting, search, offline cached forecasts, and verifying installation without Metro.

## Official references

- [SDK 58 splash-screen API](https://docs.expo.dev/versions/v58.0.0/sdk/splash-screen/)
- [SDK 58 app configuration](https://docs.expo.dev/versions/v58.0.0/config/app/)
- [Splash and icon requirements](https://docs.expo.dev/develop/user-interface/splash-screen-and-app-icon/)
- [Internal distribution and iOS provisioning](https://docs.expo.dev/build/internal-distribution/)
- [EAS profile schema](https://docs.expo.dev/eas/json/)
