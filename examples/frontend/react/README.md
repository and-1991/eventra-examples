# Eventra + React

![demo](./demo.gif)
<sub>Real session on eventra-cli 2.7.12 / eventra-sdk 2.3.0: `sync`, `check`, detected events, and an SDK call reaching the mock server.</sub>

React (Vite) + **Eventra SDK** + **Eventra CLI**.

---

## CLI and React

`.tsx` files **are** scanned, but this example keeps **all event name literals** in `src/events.ts` so the list stays in one place (same pattern as Vue/Svelte).

| File | Role |
|------|------|
| `src/events.ts` | Literals + `trackReactPageView()` / `trackReactClick()` |
| `src/tracker.ts` | SDK + `trackFeature()` |
| `src/App.tsx` | UI — no `"event_name"` strings |

---

## Project structure

```
react/
├── eventra.json
└── src/
    ├── tracker.ts
    ├── events.ts
    ├── patterns.tsx        # tracking forms the CLI reads, see below
    ├── pattern-names.ts    # read through import * as
    └── App.tsx
```

---

## Run

```bash
pnpm dev:react
```

| Service | URL |
|---------|-----|
| App | http://localhost:3000 |
| SDK | http://localhost:4000/track |

---

## Tracking forms (CLI 2.7.10 / 2.7.11)

Each of these sends a real event when the page loads, and `eventra sync` finds every name. Code: `src/patterns.tsx`, called from the page.

| Event | Form |
|-------|------|
| `react_cast_tracker` | a tracking function behind a type cast, `const capture = useCapture() as Capture` (CLI 2.7.10) |
| `react_passed_tracker` | a tracking function handed to another function that writes the name itself, `reportMetric(capture, 5)` (CLI 2.7.10) |
| `react_hook_member` | a member of a call result whose type is declared, `const analytics = useAnalytics(); analytics.trackEvent(...)` with `useAnalytics(): Analytics` (CLI 2.7.11) |
| `react_callback_prop` | a callback prop the child calls with its own tracker, `<Child onOpen={(c) => c("react_callback_prop")} />` (CLI 2.7.10) |

This example has no `@types/react`, so these are read from the code alone.

---

## Newer forms (CLI 2.7.12, SDK 2.3.0)

Each of these sends a real event on load (the attribute on click), and `eventra sync` finds every name. Code: `src/patterns.tsx` and `src/pattern-names.ts`.

| Event | Form |
|-------|------|
| `react_array_param` | a wrapper that takes its name out of an array pattern, `sendFirst([event, props])` called as `sendFirst(["react_array_param", {...}])` (CLI 2.7.12) |
| `react_args_index` | a wrapper that reads an index of its rest parameter, `(...args) => tracker.track(args[0])` (CLI 2.7.12) |
| `react_namespace_const` | a constant inside a namespace, `namespace PatternEvents { export const NAMESPACE = "..." }` (CLI 2.7.12; a plain string: an object inside a namespace is not read) |
| `react_import_star` | a constant of a module imported as `import * as PatternNames` (CLI 2.7.12) |
| `react_any_tracker` | a tracking function handed on through a variable typed `any`, `const viaAny: any = reportAny; viaAny({ send })` (CLI 2.7.12) |
| `react_typed_event` | typed event names, `tracker as Eventra<PatternEvent>`: `track()` then accepts only the listed names (SDK 2.3.0) |
| `react_attribute_click` | `data-analytics="react_attribute_click"` on a button rendered by `Patterns`, read through the `sinks` rule `{ "attribute": "data-analytics" }` (CLI 2.7.12); one delegated click listener sends the attribute's value |

The tracker is created with `enabled: VITE_EVENTRA_ENABLED !== "false"` (SDK 2.3.0: `false` makes a tracker that sends and stores nothing, every method still safe to call) and `defaultProperties: { example: "..." }`, added to every event. After the patterns run, `tracker.setDefaultProperties(...)` replaces them for the events that follow.

The listener's `tracker.track(name)` cannot be resolved from the code, so `sync` lists that line as a dynamic name; `react_attribute_click` itself comes from the attribute rule. It is not declared in `dynamicEvents`: a non-empty `dynamicEvents` would make `check --strict` skip every dynamic name, including the ones this example shows on purpose.

---

## Eventra CLI

```bash
cd examples/frontend/react
export EVENTRA_API_KEY=test   # mock key; eventra.json has no apiKey
eventra sync                  # discover events and write them to eventra.json
eventra check                 # exit code 1 on drift (CI gate)
```

**Detected events:** `check_mode`, `new_event`, `react_any_tracker`, `react_args_index`, `react_array_param`, `react_attribute_click`, `react_callback_prop`, `react_cast_tracker`, `react_click`, `react_click_enum`, `react_hook_member`, `react_import_star`, `react_jsx_attr_click`, `react_jsx_dynamic_attr_click`, `react_namespace_const`, `react_page_view`, `react_passed_tracker`, `react_typed_event`

---

## Docs

https://eventra.dev/docs
