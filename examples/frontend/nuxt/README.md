# Eventra + Nuxt

![demo](./demo.gif)
<sub>Real session on eventra-cli 2.7.12 / eventra-sdk 2.3.0: `sync`, `check`, detected events, and an SDK call reaching the mock server.</sub>

Nuxt 3 + **Eventra SDK** + **Eventra CLI** + **@eventra_dev/cli-plugin-vue**.

---

## CLI and Nuxt

Nuxt pages/layouts/components are ordinary `.vue` SFCs, so `@eventra_dev/cli-plugin-vue` parses them the same way it parses standalone Vue components — no extra config beyond listing the plugin.

| File | Role |
|------|------|
| `utils/tracker.ts` | SDK instance + `trackFeature()` wrapper — auto-imported project-wide by Nuxt |
| `pages/index.vue` | Calls `trackFeature("nuxt_page_view")` directly in `<script setup>`; tracks clicks declaratively via `event="…"` |
| `pages/auto-import.vue` | Calls `trackFeature("nuxt_auto_import_click")` with **no explicit import at all** — resolved purely through Nuxt's auto-import |
| `components/TrackedButton.vue` | Generic button that fires whatever `event` prop it's given |

**Detection sources exercised here:**

- Direct wrapper call in `<script setup>` → `trackFeature("nuxt_page_view")`
- Literal template attribute → `<TrackedButton event="nuxt_click">`
- Dynamic template attribute resolved through script scope → `<TrackedButton :event="DYNAMIC_FEATURE">`
- **Nuxt auto-import, confirmed end-to-end**: `trackFeature()` resolved with zero explicit `import` statement, via the real generated `.nuxt/imports.d.ts`. This requires `tsconfig.json` to `extend` `./.nuxt/tsconfig.json` (already wired in this example) — without it, `eventra sync` cannot see Nuxt's ambient auto-import types and silently misses the call. `.nuxt/` is generated automatically by `nuxt prepare` on `pnpm install` (postinstall); run `pnpm exec nuxt prepare` manually if it is missing.

---

## Project structure

```
nuxt/
├── eventra.json
├── tsconfig.json      # extends ./.nuxt/tsconfig.json — required for auto-import resolution
├── utils/
│   └── tracker.ts
├── components/
│   └── TrackedButton.vue
└── pages/
    ├── index.vue
    └── auto-import.vue
```

---

## Run

```bash
pnpm dev:nuxt
```

| Service | URL |
|---------|-----|
| App | http://localhost:3000 |
| SDK | http://localhost:4000/track |

---

## Tracking forms (CLI 2.7.10 / 2.7.11)

Each of these sends a real event when the page loads, and `eventra sync` finds every name. Code: `composables/patterns.ts`, called from the page.

| Event | Form |
|-------|------|
| `nuxt_cast_tracker` | a tracking function behind a type cast, `const capture = useCapture() as Capture` (CLI 2.7.10) |
| `nuxt_passed_tracker` | a tracking function handed to another function that writes the name itself, `reportMetric(capture, 5)` (CLI 2.7.10) |
| `nuxt_hook_member` | a member of a call result whose type is declared, `const analytics = useAnalytics(); analytics.trackEvent(...)` with `useAnalytics(): Analytics` (CLI 2.7.11) |
| `nuxt_props_any_name` | `components/SectionView.vue`: a `defineProps` prop of any name (`viewName`). `pages/index.vue` imports this one explicitly (an explicit import of the same name wins); since cli-plugin-vue 1.3.8 a component used with no import is followed too, see `nuxt_auto_component` below |

---

## Eventra CLI

```json
{
  "plugins": ["@eventra_dev/cli-plugin-vue"],
  "sinks": [{ "attribute": "data-analytics" }]
}
```

```bash
cd examples/frontend/nuxt
export EVENTRA_API_KEY=test   # mock key; eventra.json has no apiKey
eventra sync                  # discover events and write them to eventra.json
eventra check                 # exit code 1 on drift (CI gate)
```

**Detected events:** `nuxt_any_tracker`, `nuxt_args_index`, `nuxt_array_param`, `nuxt_attribute_bound`, `nuxt_attribute_click`, `nuxt_auto_component`, `nuxt_auto_import_click`, `nuxt_cast_tracker`, `nuxt_click`, `nuxt_dynamic_feature`, `nuxt_hook_member`, `nuxt_import_star`, `nuxt_kebab_component`, `nuxt_lazy_component`, `nuxt_namespace_const`, `nuxt_page_view`, `nuxt_passed_tracker`, `nuxt_props_any_name`, `nuxt_typed_event`

---

## CLI 2.7.12 and SDK 2.3.0

Each of these sends a real event when the page loads, and `eventra sync` finds every name. Code: `composables/patterns.ts` (`runNewPatterns()`), `components/AttributeButtons.vue`.

| Event | Form |
|-------|------|
| `nuxt_typed_event` | typed event names (SDK 2.3.0): `const typed = tracker as Eventra<PatternEvent>`, so `typed.track()` takes only the names of `PatternEvent`; the CLI reads the calls the same way |
| `nuxt_array_param` | a wrapper that takes the name out of an array pattern, `function sendFirst([event, props])`, read at each call (CLI 2.7.12) |
| `nuxt_args_index` | a wrapper that reads `args[0]` of a rest parameter, `function sendArgs(...args)` (CLI 2.7.12) |
| `nuxt_namespace_const` | a constant inside a namespace, `PatternEvents.NAMESPACE` (CLI 2.7.12) |
| `nuxt_import_star` | a constant read through `import * as PatternNames` (CLI 2.7.12). Only plain string constants: an object reached this way (`PatternNames.OBJ.key`) is not resolved yet (FINDINGS #23) |
| `nuxt_any_tracker` | a tracking function handed on through a variable typed `any`, `const viaAny: any = reportAny; viaAny(capture)` (CLI 2.7.12) |
| `nuxt_attribute_click` | `data-analytics="nuxt_attribute_click"` in `components/AttributeButtons.vue`, read through the sink rule `{ "attribute": "data-analytics" }` in `eventra.json` (CLI 2.7.12, cli-plugin-vue 1.3.8) |
| `nuxt_attribute_bound` | the same attribute with a bound value, `:data-analytics="nuxtAttributeBoundName"` |
| `nuxt_auto_component` | `components/patterns/AutoButton.vue` used with no import as `<PatternsAutoButton name="...">`: cli-plugin-vue 1.3.8 matches the tag to the file the way Nuxt names it (folders and file name in PascalCase) and follows the `name` prop |
| `nuxt_lazy_component` | the same component as `<LazyPatternsAutoButton>` (the `Lazy` prefix) |
| `nuxt_kebab_component` | the same component as `<patterns-auto-button>` (kebab-case) |

A delegated click listener sends the `data-analytics` value of whatever is clicked. The CLI cannot know that value at the listener, so it lists that line as a dynamic name; the two names themselves come from the attribute rule. They are not declared in `dynamicEvents`: a non-empty `dynamicEvents` would make `check --strict` skip every dynamic name, including the ones this example shows on purpose.

SDK 2.3.0 options in `utils/tracker.ts`:

| Option | Here |
|--------|------|
| `enabled` | `VITE_EVENTRA_ENABLED=false` makes a tracker that sends, stores and schedules nothing; tracking is on by default |
| `defaultProperties` | `{ example: "nuxt" }` on every event; a property of the event itself wins |
| `setDefaultProperties()` | called from `pages/index.vue` on mount with the whole new object (it replaces the earlier one) |

**Pitfall (FINDINGS #24).** A bound value in a component whose `<script>` has no `import` is read in TypeScript's global scope. If two such components declare a variable with the same name (`const name = ...`), the bound value of one takes the other's value and its event is lost with no message. A component with any `import`, or a variable name no other component uses, is read correctly; `AttributeButtons` has both.

---

## Docs

https://eventra.dev/docs
