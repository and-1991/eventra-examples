# Eventra + Google Analytics 4 (Vite + React)

![demo](./demo.gif)
<sub>Real session on eventra-cli 2.7.12: `sync` and `check` read events through the analytics `sinks` preset.</sub>

A Vite + React shop using **react-ga4**: a `trackEvent` wrapper around `ReactGA.event(...)` plus a direct `ReactGA.event({ category, action })` call. Enabled in `eventra.json` through the `ga4` preset:

```json
{ "sinks": [{ "preset": "ga4" }] }
```

| File | GA4 usage |
|------|-----------|
| `src/lib/ga.ts` | `ReactGA.initialize`, `trackEvent()` wrapper; `ReactGA.send({ hitType: "pageview" })` is not an event |
| `src/lib/events.ts` | event names |
| `src/lib/tracking.ts` | tracking functions behind a cast, handed to a function, and read from a typed hook result (below) |
| `src/lib/release-forms.ts`, `src/lib/pattern-names.ts` | an array parameter, a rest index, namespace and `import * as` constants, a tracker through `any` (read since eventra-cli 2.7.12, below) |
| `src/components/*.tsx` | wrapper calls with constants + `ReactGA.event({ action })` |

```bash
pnpm dev:ga4

cd examples/analytics/ga4
export EVENTRA_API_KEY=test   # mock key; eventra.json has no apiKey (sync drops an empty one since cli 2.7.8)
eventra sync              # 12 events
eventra check
```

## Tracking functions handed around (eventra-cli 2.7.10, 2.7.11)

`src/lib/tracking.ts` and `src/components/TrackingPatterns.tsx` send three more events through `ReactGA.event`, each in a form eventra-cli 2.7.5 did not find (checked: its `check` lists all three as missing):

| Form | Event |
|------|-------|
| a tracking function behind a type cast (`const x = useX() as Fn`) | `cast_event_used` |
| a tracking function handed to another function that names the event | `passed_event_used` |
| a member of a hook's result whose type is declared (`function useAnalytics(): Analytics`, then `analytics.trackEvent(...)`) | `hook_member_used` |

GA4 loaded by a `<script>` tag with no package is in [`examples/analytics/ga4-script-tag`](../ga4-script-tag).

## Forms read since eventra-cli 2.7.12

`src/lib/release-forms.ts` (button in `src/components/TrackingPatterns.tsx`) sends five more events, each in a form eventra-cli 2.7.11 did not read. Checked with 2.7.11 on the same files: it listed the first four as dynamic names (causes `pattern`, `expression`, `variable`, `variable`) and lost the last one with no message:

| Form | Event |
|------|-------|
| the event name taken out of an array parameter (`function sendFirst([event, props])`), read at each call | `array_param_used` |
| an index of a rest parameter (`(...args) => ReactGA.event(args[0])`) | `rest_index_used` |
| a constant inside a namespace (`PatternEvents.NAMESPACE`) | `namespace_const_used` |
| a constant of a module imported as `import * as PatternNames` | `import_star_const_used` |
| a tracking function handed to another function through a variable typed `any` (`const later: any = reportLater; later(track)`) | `any_tracker_used` |

Only a plain string constant inside a namespace is read: an object (`PatternEvents.OBJ.name`), also through `import * as`, is still reported as a dynamic name.

Other GA4 shapes (`gtag("event", ...)`, `@next/third-parties`, `vue-gtag`, `nuxt-gtag`) are covered by the detector fixture in [`tools/analytics-fixture-ga4`](../../../tools/analytics-fixture-ga4).
