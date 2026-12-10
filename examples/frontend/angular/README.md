# Eventra + Angular

![demo](./demo.gif)
<sub>Real session on eventra-cli 2.7.12 / eventra-sdk 2.3.0: `sync`, `check`, detected events, and an SDK call reaching the mock server.</sub>

Angular (CLI) + **Eventra SDK** + **Eventra CLI**.

---

## CLI and Angular

Component file is `.ts` (scannable), but **event literals** live in `src/app/events.ts` so tracking logic is not mixed with templates.

| File | Role |
|------|------|
| `src/app/events.ts` | `tracker.track("…")` literals |
| `src/app/app.component.ts` | Calls `trackAngularPageView()` / `trackAngularClick()` |

Uses direct SDK `track()` (no `trackFeature` wrapper).

---

## Project structure

```
angular/
├── eventra.json
└── src/app/
    ├── events.ts
    ├── patterns.ts                   # helpers for the tracker forms below
    ├── pattern-names.ts              # read through import * as
    ├── tracked-button.component.ts   # an @Input() of any name sent to track()
    ├── aliased.component.ts          # imports Component as NgComponent
    └── app.component.ts
```

---

## Run

```bash
pnpm dev:angular
```

| Service | URL |
|---------|-----|
| App | http://localhost:3000 |
| SDK | http://localhost:4000/track |

---

## Eventra CLI

```bash
cd examples/frontend/angular
export EVENTRA_API_KEY=test   # mock key; eventra.json has no apiKey (CLI 2.7.8+)
eventra sync                  # discover events and write them to eventra.json
eventra check                 # exit code 1 on drift (CI gate)
```

**Detected events:** `angular_aliased_component`, `angular_any_tracker`, `angular_args_index`, `angular_array_param`, `angular_attribute_click`, `angular_cast_tracker`, `angular_click`, `angular_control_flow_else_click`, `angular_control_flow_if_click`, `angular_dynamic_field_click`, `angular_dynamic_getter_click`, `angular_hook_member`, `angular_import_star`, `angular_input_any_name`, `angular_interpolated_attr`, `angular_interpolated_step`, `angular_namespace_const`, `angular_ngif_click`, `angular_page_view`, `angular_passed_tracker`, `angular_template_literal_click`, `angular_typed_event`

---

## Newer tracker forms (CLI 2.7.10 to 2.7.12, SDK 2.3.0, cli-plugin-angular 1.3.8 / 1.3.9)

| Event | Where | Form |
|---|---|---|
| `angular_cast_tracker` | `AppComponent` constructor | a tracking function behind a type cast: `const capture = makeCapture() as Capture` (CLI 2.7.10) |
| `angular_passed_tracker` | `AppComponent` constructor | the tracker handed to a function that writes the name: `reportMetric(capture, 3)` (CLI 2.7.10) |
| `angular_hook_member` | `AppComponent` constructor | a member of a call result with a declared type: `useAnalytics(): Analytics`, then `analytics.trackEvent(...)` (CLI 2.7.11) |
| `angular_array_param` | `AppComponent` constructor | a wrapper that takes its name out of an array pattern: `sendFirst([event, props])` (CLI 2.7.12) |
| `angular_args_index` | `AppComponent` constructor | a wrapper that reads an index of its rest parameter: `(...args) => tracker.track(args[0])` (CLI 2.7.12) |
| `angular_namespace_const` | `AppComponent` constructor | a constant inside a namespace: `namespace PatternEvents { export const NAMESPACE = "..." }` (CLI 2.7.12; a plain string: an object inside a namespace is not read) |
| `angular_import_star` | `AppComponent` constructor | a constant of a module imported as `import * as PatternNames` (CLI 2.7.12) |
| `angular_any_tracker` | `AppComponent` constructor | a tracking function handed on through a variable typed `any`: `const viaAny: any = reportAny; viaAny({ send: capture })` (CLI 2.7.12) |
| `angular_typed_event` | `AppComponent` constructor | typed event names: `tracker as Eventra<PatternEvent>`, so `track()` accepts only the listed names (SDK 2.3.0) |
| `angular_aliased_component` | `aliased.component.ts` template | `import { Component as NgComponent }`: the plugin still pairs the template with the class |
| `angular_input_any_name` | `app.component.html` | `<app-tracked-button trackName="..." />`, an `@Input()` of any name sent to `track()` |
| `angular_interpolated_attr` | `app.component.html` | `attr.event="{{ interpolatedName }}"`, the value of the component field (cli-plugin-angular 1.3.9) |
| `angular_interpolated_step` | `app.component.html` | `attr.event="angular_{{ step }}_step"`, read as a template string of the text and the field (cli-plugin-angular 1.3.9) |
| `angular_attribute_click` | `app.component.html` | `data-analytics="angular_attribute_click"`, read through the `sinks` rule `{ "attribute": "data-analytics" }` (CLI 2.7.12); one delegated click listener sends the attribute's value |

The constructor forms are sent on load, the template ones on click. With cli-plugin-angular 1.3.8 an interpolated `attr.event="{{ legacyItem }}"` in the same template made the plugin drop every component input of that template, so `angular_input_any_name` was not found; 1.3.9 rebuilds each binding from Angular's parsed expression and it is found now.

The tracker in `events.ts` is created with `enabled: EVENTRA_ENABLED` (SDK 2.3.0: `false` makes a tracker that sends and stores nothing, every method still safe to call; set it from an environment file) and `defaultProperties: { example: "angular" }`, added to every event. After the constructor forms, `tracker.setDefaultProperties(...)` replaces them for the events that follow. The listener's `tracker.track(name)` cannot be resolved from the code, so `sync` lists that line as a dynamic name; `angular_attribute_click` itself comes from the attribute rule. It is not declared in `dynamicEvents`: a non-empty `dynamicEvents` would make `check --strict` skip every dynamic name, including the ones this example shows on purpose.

---|---|---|
| `angular_cast_tracker` | `AppComponent` constructor | a tracking function behind a type cast: `const capture = makeCapture() as Capture` (CLI 2.7.10) |
| `angular_passed_tracker` | `AppComponent` constructor | the tracker handed to a function that writes the name: `reportMetric(capture, 3)` (CLI 2.7.10) |
| `angular_hook_member` | `AppComponent` constructor | a member of a call result with a declared type: `useAnalytics(): Analytics`, then `analytics.trackEvent(...)` (CLI 2.7.11) |
| `angular_aliased_component` | `aliased.component.ts` template | `import { Component as NgComponent }`: the plugin still pairs the template with the class |
| `angular_input_any_name` | `app.component.html` | `<app-tracked-button trackName="..." />`, an `@Input()` of any name sent to `track()` |

The first three are sent on load, the last two on click. `angular_input_any_name` is sent at runtime but is not found by `eventra sync` with cli-plugin-angular 1.3.8: an interpolated `attr.event="{{ legacyItem }}"` elsewhere in the same template makes the plugin drop every component input of that template, with no message. Without that line it is found.

---

## Docs

https://eventra.dev/docs
