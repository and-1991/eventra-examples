# Eventra + Segment (Vite + React)

![demo](./demo.gif)
<sub>Real session on eventra-cli 2.7.12: `sync` and `check` read events through the analytics `sinks` preset.</sub>

A Vite + React app using **@segment/analytics-next**: one shared `AnalyticsBrowser.load(...)` client, a thin `trackEvent` wrapper, and a couple of direct `analytics.track(...)` calls. Enabled in `eventra.json` through the `segment` preset:

```json
{ "sinks": [{ "preset": "segment" }] }
```

| File | Segment usage |
|------|---------------|
| `src/lib/analytics.ts` | `AnalyticsBrowser.load()` client and the `trackEvent()` wrapper |
| `src/lib/events.ts` | event names (spaces are fine: `Signed Up`) |
| `src/lib/tracking.ts` | tracking functions behind a cast, handed to a function, and read from a typed hook result (below) |
| `src/lib/release-forms.ts`, `src/lib/pattern-names.ts` | an array parameter, a rest index, namespace and `import * as` constants, a tracker through `any` (read since eventra-cli 2.7.12, below) |
| `src/components/*.tsx` | wrapper calls with constants + a direct `analytics.track("Docs Opened")`; `identify` and `page` are not events |

```bash
pnpm dev:segment

cd examples/analytics/segment
export EVENTRA_API_KEY=test   # mock key; eventra.json has no apiKey (sync drops an empty one since cli 2.7.8)
eventra sync              # 12 events
eventra check
```

## Tracking functions handed around (eventra-cli 2.7.10, 2.7.11)

`src/lib/tracking.ts` and `src/components/TrackingPatterns.tsx` send three more events through `analytics.track`, each in a form eventra-cli 2.7.5 did not find (checked: its `check` lists all three as missing):

| Form | Event |
|------|-------|
| a tracking function behind a type cast (`const x = useX() as Fn`) | `Cast Track Used` |
| a tracking function handed to another function that names the event | `Passed Track Used` |
| a member of a hook's result whose type is declared (`function useAnalytics(): Analytics`, then `analytics.trackEvent(...)`) | `Hook Member Used` |

## Forms read since eventra-cli 2.7.12

`src/lib/release-forms.ts` (button in `src/components/TrackingPatterns.tsx`) sends five more events, each in a form eventra-cli 2.7.11 did not read. Checked with 2.7.11 on the same files: it listed the first four as dynamic names (causes `pattern`, `expression`, `variable`, `variable`) and lost the last one with no message:

| Form | Event |
|------|-------|
| the event name taken out of an array parameter (`function sendFirst([event, props])`), read at each call | `Array Param Used` |
| an index of a rest parameter (`(...args) => analytics.track(args[0])`) | `Rest Index Used` |
| a constant inside a namespace (`PatternEvents.NAMESPACE`) | `Namespace Const Used` |
| a constant of a module imported as `import * as PatternNames` | `Import Star Const Used` |
| a tracking function handed to another function through a variable typed `any` (`const later: any = reportLater; later(track)`) | `Any Tracker Used` |

Only a plain string constant inside a namespace is read: an object (`PatternEvents.OBJ.name`), also through `import * as`, is still reported as a dynamic name.

Every call shape and edge case is covered by the detector fixture in [`tools/analytics-fixture-segment`](../../../tools/analytics-fixture-segment).
