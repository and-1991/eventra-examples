# Eventra + Vue

![demo](./demo.gif)
<sub>Real session on eventra-cli 2.7.12 / eventra-sdk 2.3.0: `sync`, `check`, detected events, and an SDK call reaching the mock server.</sub>

Vue 3 (Vite) + **Eventra SDK** + **Eventra CLI** + **@eventra_dev/cli-plugin-vue**.

---

## CLI and Vue

The CLI core only walks `.ts`/`.tsx`/`.js`/`.jsx` — `@eventra_dev/cli-plugin-vue` teaches it `.vue` on top of that, so `track()` calls (direct or via `trackFeature()`) work the same inside `<script setup>` as in a plain `.ts` file, and `event="…"` attributes in `<template>` are picked up too.

| File | Role |
|------|------|
| `src/tracker.ts` | `Eventra` SDK instance + `trackFeature()` wrapper |
| `src/App.vue` | Calls `trackFeature("vue_page_view")` directly in `<script setup>`; tracks clicks declaratively via `event="…"` |
| `src/components/TrackedButton.vue` | Generic button that fires whatever `event` prop it's given |
| `src/fixtures/DynamicEvents.vue` | `:event="const"` resolving to a literal, and an unresolvable `:event` reported as a dynamic occurrence |
| `src/fixtures/StructuralEvents.vue` | `v-if`, `v-for`, a `<slot>`, and multiple tracked siblings in one file |
| `src/fixtures/ExternalBlocks.vue` (+ `.logic.ts` / `.template.html`) | `<script src="...">` and `<template src="...">` — both resolved and scanned |
| `src/fixtures/MixedScript.vue` | `<script>` and `<script setup>` present together in the same file, both merged and scanned |

**Detection sources exercised here:**

- Direct wrapper call in `<script setup>` → `trackFeature("vue_page_view")`
- Literal template attribute → `<TrackedButton event="vue_click">`
- Dynamic template attribute resolved through script scope → `<TrackedButton :event="SECONDARY_CLICK">`
- Dynamic template attribute that does **not** resolve to a literal → reported as a dynamic occurrence, not dropped
- `v-if` / `v-for` / slots / multiple tracked elements in one component
- External `<script src>` / `<template src>` blocks
- `<script>` + `<script setup>` merged in the same file

See [examples/frontend/nuxt](../nuxt) for the same plugin covering Nuxt's auto-import composables end-to-end.

---

## Project structure

```
vue/
├── eventra.json
└── src/
    ├── tracker.ts
    ├── components/
    │   └── TrackedButton.vue
    ├── fixtures/
    │   ├── DynamicEvents.vue
    │   ├── StructuralEvents.vue
    │   ├── ExternalBlocks.vue (+ .logic.ts, .template.html)
    │   └── MixedScript.vue
    └── App.vue
```

---

## Run

```bash
pnpm dev:vue
```

| Service | URL |
|---------|-----|
| App | http://localhost:3000 |
| SDK | http://localhost:4000/track |

---

## Tracking forms (CLI 2.7.10 / 2.7.11)

Each of these sends a real event when the page loads, and `eventra sync` finds every name. Code: `src/patterns.ts`, called from the page.

| Event | Form |
|-------|------|
| `vue_cast_tracker` | a tracking function behind a type cast, `const capture = useCapture() as Capture` (CLI 2.7.10) |
| `vue_passed_tracker` | a tracking function handed to another function that writes the name itself, `reportMetric(capture, 5)` (CLI 2.7.10) |
| `vue_hook_member` | a member of a call result whose type is declared, `const analytics = useAnalytics(); analytics.trackEvent(...)` with `useAnalytics(): Analytics` (CLI 2.7.11) |
| `vue_props_any_name` | `components/SectionView.vue`: a `defineProps` prop of any name (`viewName`) that reaches `trackFeature()`, used as `<SectionView view-name="vue_props_any_name">` |
| `vue_props_tsx_sfc` | `components/TsxSection.vue`: the same in a `<script setup lang="tsx">` component (read as `.vue.tsx` by cli-plugin-vue) |

---

## Eventra CLI

```json
{
  "plugins": ["@eventra_dev/cli-plugin-vue"],
  "sinks": [{ "attribute": "data-analytics" }]
}
```

```bash
cd examples/frontend/vue
export EVENTRA_API_KEY=test   # mock key; eventra.json has no apiKey
eventra sync                  # discover events and write them to eventra.json
eventra check                 # exit code 1 on drift (CI gate)
```

**Detected events:** `vue_any_tracker`, `vue_args_index`, `vue_array_param`, `vue_attribute_bound`, `vue_attribute_click`, `vue_cast_tracker`, `vue_click`, `vue_dynamic_resolved`, `vue_dynamic_unresolved_runtime`, `vue_external_script_click`, `vue_external_template_click`, `vue_for_click`, `vue_hook_member`, `vue_if_click`, `vue_import_star`, `vue_mixed_script_click`, `vue_mixed_template_click`, `vue_multi_a`, `vue_multi_b`, `vue_namespace_const`, `vue_page_view`, `vue_passed_tracker`, `vue_props_any_name`, `vue_props_tsx_sfc`, `vue_secondary_click`, `vue_slot_click`, `vue_typed_event`

---

## CLI 2.7.12 and SDK 2.3.0

Each of these sends a real event when the page loads, and `eventra sync` finds every name. Code: `src/patterns.ts` (`runNewPatterns()`), `src/components/AttributeButtons.vue`.

| Event | Form |
|-------|------|
| `vue_typed_event` | typed event names (SDK 2.3.0): `const typed = tracker as Eventra<PatternEvent>`, so `typed.track()` takes only the names of `PatternEvent`; the CLI reads the calls the same way |
| `vue_array_param` | a wrapper that takes the name out of an array pattern, `function sendFirst([event, props])`, read at each call (CLI 2.7.12) |
| `vue_args_index` | a wrapper that reads `args[0]` of a rest parameter, `function sendArgs(...args)` (CLI 2.7.12) |
| `vue_namespace_const` | a constant inside a namespace, `PatternEvents.NAMESPACE` (CLI 2.7.12) |
| `vue_import_star` | a constant read through `import * as PatternNames` (CLI 2.7.12). Only plain string constants: an object reached this way (`PatternNames.OBJ.key`) is not resolved yet (FINDINGS #23) |
| `vue_any_tracker` | a tracking function handed on through a variable typed `any`, `const viaAny: any = reportAny; viaAny(capture)` (CLI 2.7.12) |
| `vue_attribute_click` | `data-analytics="vue_attribute_click"` in `src/components/AttributeButtons.vue`, read through the sink rule `{ "attribute": "data-analytics" }` in `eventra.json` (CLI 2.7.12, cli-plugin-vue 1.3.8) |
| `vue_attribute_bound` | the same attribute with a bound value, `:data-analytics="vueAttributeBoundName"` |

A delegated click listener sends the `data-analytics` value of whatever is clicked. The CLI cannot know that value at the listener, so it lists that line as a dynamic name; the two names themselves come from the attribute rule. They are not declared in `dynamicEvents`: a non-empty `dynamicEvents` would make `check --strict` skip every dynamic name, including the ones this example shows on purpose.

SDK 2.3.0 options in `src/tracker.ts`:

| Option | Here |
|--------|------|
| `enabled` | `VITE_EVENTRA_ENABLED=false` makes a tracker that sends, stores and schedules nothing; tracking is on by default |
| `defaultProperties` | `{ example: "vue" }` on every event; a property of the event itself wins |
| `setDefaultProperties()` | called from `App.vue` on mount with the whole new object (it replaces the earlier one) |

**Pitfall (FINDINGS #24).** A bound value in a component whose `<script>` has no `import` is read in TypeScript's global scope. If two such components declare a variable with the same name (`const name = ...`), the bound value of one takes the other's value and its event is lost with no message. A component with any `import`, or a variable name no other component uses, is read correctly; `AttributeButtons` has both.

---

## Docs

https://eventra.dev/docs
