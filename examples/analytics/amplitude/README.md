# Eventra + Amplitude (Express)

![demo](./demo.gif)
<sub>Real session on eventra-cli 2.7.12: `sync` and `check` read events through the analytics `sinks` preset.</sub>

An Express API using **@amplitude/analytics-node**: a `trackEvent` wrapper plus a direct `amplitude.track({ event_type })` call. Enabled in `eventra.json` through the `amplitude` preset:

```json
{ "sinks": [{ "preset": "amplitude" }] }
```

| File | Amplitude usage |
|------|-----------------|
| `src/lib/analytics.ts` | `amplitude.init`, `trackEvent()` wrapper |
| `src/lib/events.ts` | event names (spaces are fine: `Order Placed`) |
| `src/lib/tracking.ts` | tracking functions behind a cast, handed to a function, and read from a typed factory result (below) |
| `src/lib/release-forms.ts`, `src/lib/pattern-names.ts` | an array parameter, a rest index, namespace and `import * as` constants, a tracker through `any` (read since eventra-cli 2.7.12, below) |
| `src/routes/*.ts` | wrapper calls with constants/literals + the object form |

```bash
pnpm dev:amplitude

cd examples/analytics/amplitude
export EVENTRA_API_KEY=test   # mock key; eventra.json has no apiKey (sync drops an empty one since cli 2.7.8)
eventra sync              # 12 events
eventra check
```

## Tracking functions handed around (eventra-cli 2.7.10, 2.7.11)

`src/lib/tracking.ts` and `src/routes/patterns.ts (`POST /patterns/:id`)` send three more events through `amplitude.track`, each in a form eventra-cli 2.7.5 did not find (checked: its `check` lists all three as missing):

| Form | Event |
|------|-------|
| a tracking function behind a type cast (`const x = useX() as Fn`) | `Cast Track Used` |
| a tracking function handed to another function that names the event | `Passed Track Used` |
| a member of a factory's result whose type is declared (`function getUserAnalytics(id): UserAnalytics`, then `analytics.trackEvent(...)`) | `Hook Member Used` |

## Forms read since eventra-cli 2.7.12

`src/lib/release-forms.ts` (called from `POST /patterns/:id`) sends five more events, each in a form eventra-cli 2.7.11 did not read. Checked with 2.7.11 on the same files: it listed the array pattern and the two constants as dynamic names (causes `pattern`, `variable`, `variable`), and lost `args[1]` (the call was shown only under "Inside a wrapper") and the `any` hand-off with no message:

| Form | Event |
|------|-------|
| the event name taken out of an array parameter (`function sendFirst([event, props])`), read at each call | `Array Param Used` |
| an index of a rest parameter (`(...args) => amplitude.track(args[1], undefined, { user_id: args[0] })`) | `Rest Index Used` |
| a constant inside a namespace (`PatternEvents.NAMESPACE`) | `Namespace Const Used` |
| a constant of a module imported as `import * as PatternNames` | `Import Star Const Used` |
| a tracking function handed to another function through a variable typed `any` (`const later: any = reportLater; later(track)`) | `Any Tracker Used` |

Only a plain string constant inside a namespace is read: an object (`PatternEvents.OBJ.name`), also through `import * as`, is still reported as a dynamic name.

Browser SDK and legacy `amplitude-js` shapes are covered by the detector fixture in [`tools/analytics-fixture-amplitude`](../../../tools/analytics-fixture-amplitude).
