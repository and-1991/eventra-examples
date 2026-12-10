# Eventra + Vanilla (TypeScript)

![demo](./demo.gif)
<sub>Real session on eventra-cli 2.7.12 / eventra-sdk 2.3.0: `sync`, `check`, detected events, and an SDK call reaching the mock server.</sub>

TypeScript + Vite, no UI framework — **Eventra SDK** + **Eventra CLI**.

---

## CLI and Vanilla

All code is plain `.ts` — **full CLI support**, no SFC workarounds.

| File | Role |
|------|------|
| `src/events.ts` | Event literals |
| `src/tracker.ts` | SDK + `trackFeature()` |
| `src/client.ts` | DOM wiring |

Use `@eventra_dev/eventra-sdk` npm import (not CDN) so static analysis resolves the SDK.

---

## Project structure

```
vanilla/
├── eventra.json
├── index.html
└── src/
    ├── tracker.ts
    ├── events.ts
    ├── patterns.ts         # tracking forms the CLI reads, see below
    ├── pattern-names.ts    # read through import * as
    └── client.ts
```

---

## Run

```bash
pnpm dev:vanilla
```

| Service | URL |
|---------|-----|
| App | http://localhost:3000 |
| SDK | http://localhost:4000/track |

---

## Tracking forms (CLI 2.7.10 / 2.7.11)

Each of these sends a real event when the page loads, and `eventra sync` finds every name. Code: `src/patterns.ts`.

| Event | Form |
|-------|------|
| `vanilla_cast_tracker` | a tracking function behind a type cast, `const capture = makeCapture() as Capture` (CLI 2.7.10) |
| `vanilla_passed_tracker` | a tracking function handed to another function that writes the name itself, `download({ capture })` (CLI 2.7.10) |
| `vanilla_hook_member` | a member of a call result whose type is declared, `const analytics = getAnalytics(); analytics.trackEvent(...)` with `getAnalytics(): Analytics` (CLI 2.7.11) |

---

## Newer forms (CLI 2.7.12, SDK 2.3.0)

Each of these sends a real event on load (the attribute on click), and `eventra sync` finds every name. Code: `src/patterns.ts` and `src/pattern-names.ts`.

| Event | Form |
|-------|------|
| `vanilla_array_param` | a wrapper that takes its name out of an array pattern, `sendFirst([event, props])` called as `sendFirst(["vanilla_array_param", {...}])` (CLI 2.7.12) |
| `vanilla_args_index` | a wrapper that reads an index of its rest parameter, `(...args) => tracker.track(args[0])` (CLI 2.7.12) |
| `vanilla_namespace_const` | a constant inside a namespace, `namespace PatternEvents { export const NAMESPACE = "..." }` (CLI 2.7.12; a plain string: an object inside a namespace is not read) |
| `vanilla_import_star` | a constant of a module imported as `import * as PatternNames` (CLI 2.7.12) |
| `vanilla_any_tracker` | a tracking function handed on through a variable typed `any`, `const viaAny: any = reportAny; viaAny({ send })` (CLI 2.7.12) |
| `vanilla_typed_event` | typed event names, `tracker as Eventra<PatternEvent>`: `track()` then accepts only the listed names (SDK 2.3.0) |
| `vanilla_attribute_click` | `data-analytics="vanilla_attribute_click"` on a button in `index.html`, read through the `sinks` rule `{ "attribute": "data-analytics" }` (CLI 2.7.12); one delegated click listener sends the attribute's value |

The tracker is created with `enabled: VITE_EVENTRA_ENABLED !== "false"` (SDK 2.3.0: `false` makes a tracker that sends and stores nothing, every method still safe to call) and `defaultProperties: { example: "..." }`, added to every event. After the patterns run, `tracker.setDefaultProperties(...)` replaces them for the events that follow.

The listener's `tracker.track(name)` cannot be resolved from the code, so `eventra.json` declares `vanilla_attribute_click` in `dynamicEvents`. Here that declaration is also what puts the name in `events`: the CLI reads the attribute in JSX and framework templates, not in a plain `.html` file, which it does not scan (and says nothing about).

`pnpm build` runs `tsc`, which writes `.js` next to each `.ts`. In the compiled `src/patterns.js` the namespace becomes an IIFE, and the CLI lists that `tracker.track(PatternEvents.NAMESPACE)` line as a dynamic name; the `.ts` source still gives the name.

---

## Eventra CLI

```bash
cd examples/frontend/vanilla
export EVENTRA_API_KEY=test   # mock key; eventra.json has no apiKey
eventra sync                  # discover events and write them to eventra.json
eventra check                 # exit code 1 on drift (CI gate)
```

**Detected events:** `vanilla_any_tracker`, `vanilla_args_index`, `vanilla_array_param`, `vanilla_attribute_click`, `vanilla_cast_tracker`, `vanilla_click`, `vanilla_hook_member`, `vanilla_import_star`, `vanilla_namespace_const`, `vanilla_page_view`, `vanilla_passed_tracker`, `vanilla_typed_event`

---

## Docs

https://eventra.dev/docs
