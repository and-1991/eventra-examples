# Eventra + PostHog (Next.js)

![demo](./demo.gif)
<sub>Real session on eventra-cli 2.7.12: `sync` and `check` read events through the analytics `sinks` preset.</sub>

A small Next.js app using **posthog-js** (`PostHogProvider`, `usePostHog()`) in the browser and **posthog-node** in a route handler. The CLI reads PostHog events through the `posthog` preset in `eventra.json`:

```json
{ "sinks": [{ "preset": "posthog" }] }
```

| File | PostHog usage |
|------|---------------|
| `lib/events.ts` | event names as constants |
| `components/PricingCards.tsx` | `usePostHog()` + `posthog.capture(EVENTS.x)` |
| `app/api/checkout/route.ts` | posthog-node `capture({ distinctId, event })` |
| `app/providers.tsx` | `posthog.init` and `posthog.capture("$pageview")`, which the CLI lists as an event too |
| `lib/capture.ts`, `components/TrackingPatterns.tsx` | tracking functions behind a cast, handed to a function, and read from a typed hook result (below) |
| `lib/release-forms.ts`, `lib/pattern-names.ts` | an array parameter, a rest index, namespace and `import * as` constants, a tracker through `any` (read since eventra-cli 2.7.12, below) |

```bash
pnpm dev:posthog          # app on http://localhost:3000 (PostHog host points at the mock server)

cd examples/analytics/posthog
export EVENTRA_API_KEY=test   # mock key; eventra.json has no apiKey (sync drops an empty one since cli 2.7.8)
eventra sync              # 13 events ($pageview included)
eventra check
```

## Tracking functions handed around (eventra-cli 2.7.10, 2.7.11)

`lib/capture.ts` and `components/TrackingPatterns.tsx` send three more events through `posthog.capture`, each in a form eventra-cli 2.7.5 did not find (checked: its `check` lists all three as missing):

| Form | Event |
|------|-------|
| a tracking function behind a type cast (`const x = useX() as Fn`) | `cast_capture_used` |
| a tracking function handed to another function that names the event | `passed_capture_used` |
| a member of a hook's result whose type is declared (`function useAnalytics(): Analytics`, then `analytics.trackEvent(...)`) | `hook_member_used` |

## Forms read since eventra-cli 2.7.12

`lib/release-forms.ts` (button in `components/TrackingPatterns.tsx`) sends five more events, each in a form eventra-cli 2.7.11 did not read. Checked with 2.7.11 on the same files: it listed the first four as dynamic names (causes `pattern`, `expression`, `variable`, `variable`) and lost the last one with no message:

| Form | Event |
|------|-------|
| the event name taken out of an array parameter (`function sendFirst([event, props])`), read at each call | `array_param_used` |
| an index of a rest parameter (`(...args) => posthog.capture(args[0])`) | `rest_index_used` |
| a constant inside a namespace (`PatternEvents.NAMESPACE`) | `namespace_const_used` |
| a constant of a module imported as `import * as PatternNames` | `import_star_const_used` |
| a tracking function handed to another function through a variable typed `any` (`const later: any = reportLater; later(track)`) | `any_tracker_used` |

Only a plain string constant inside a namespace is read: an object (`PatternEvents.OBJ.name`), also through `import * as`, is still reported as a dynamic name.

Every possible call shape, wrapper and edge case is covered by the detector fixture in [`tools/analytics-fixture-posthog`](../../../tools/analytics-fixture-posthog).
