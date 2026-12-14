# Eventra + React Native (Expo)

![demo](./demo.gif)
<sub>Real session on eventra-cli 2.8.0 / eventra-sdk 2.3.1: `sync`, `check`, detected events, and an SDK call reaching the mock server.</sub>

Tested on eventra-cli 2.8.0 / eventra-sdk 2.3.1. The [developers page](https://eventra.dev/developers) listed this stack as "In the docs"; this example runs it.

Expo SDK 54 / React Native 0.81. The SDK runs in React Native as a single-user app: `identify()` after sign-in and `reset()` on sign-out work, the queue and anonymous id stay in memory (no localStorage, no cookie). The app flushes when it goes to the background (`AppState`).

The same app also uses the three analytics libraries the CLI reads for React Native through `sinks` presets: `posthog-react-native` (client and the `usePostHog()` hook), `@segment/analytics-react-native` and `@amplitude/analytics-react-native`.

## Run

```bash
cd examples/mobile/react-native
pnpm start                   # Expo dev server (device, emulator or Expo Go)
pnpm smoke                   # no device: runs the tracker with navigator.product = "ReactNative"
pnpm exec expo export --platform android   # bundles the app with Metro
```

The mock ingestion server listens on http://localhost:4000 (`pnpm dev:mock` from the repository root, or started by the `dev:` scripts).

## Events

| Event | Where it comes from |
|---|---|
| `RN Amplitude Purchase` | `amplitude.track(...)`, `amplitude` preset |
| `RN Segment Purchase` | `segment.track(...)` on `createClient()`, `segment` preset |
| `rn_app_opened` | `useEffect` in `App` |
| `rn_export_pressed` | button `onPress` |
| `rn_posthog_hook_pressed` | `usePostHog().capture(...)` from `posthog-react-native`, `posthog` preset |
| `rn_posthog_purchase` | `new PostHog(...).capture(...)`, `posthog` preset |
| `rn_signed_in` | `signIn()`: `identify()`, then track |
| `rn_signed_out` | `signOut()`: track, then `reset()` |

## Notes

Checked without a device: `tsc --noEmit` passes, `expo export --platform android` bundles 925 modules, and `pnpm smoke` shows `identify()` taking effect (`getUserId()` is the user, events after it carry `userId`) and `reset()` clearing it. On an Android emulator the host's mock server is `10.0.2.2:4000`; set `EXPO_PUBLIC_EVENTRA_ENDPOINT`.

The CLI README lists `usePostHog()` from `posthog-js/react` and `@posthog/react` for the `posthog` preset; the hook from `posthog-react-native` is found too.

## Eventra CLI

```bash
cd examples/mobile/react-native
export EVENTRA_API_KEY=test   # mock key
eventra sync                  # discover events and write them to eventra.json
eventra check                 # exit code 1 on drift (CI gate)
```

## Docs

https://eventra.dev/docs
