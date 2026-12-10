# Eventra + Svelte

![demo](./demo.gif)
<sub>Real session on eventra-cli 2.7.12 / eventra-sdk 2.3.0: `sync`, `check`, detected events, and an SDK call reaching the mock server.</sub>

Svelte (Vite) + **Eventra SDK** + **Eventra CLI** + **@eventra_dev/cli-plugin-svelte**.

---

## CLI and Svelte

Two independent detection paths, verified live (see the root README's [Svelte & Astro via CLI plugins](../../../README.md#svelte--astro-via-cli-plugins) section for the full A/B test):

| Path | Needs the plugin? | Example in this repo |
|------|--------------------|-----------------------|
| Plain `track()`/`trackFeature()` **JS calls** in `<script>` or inline in the markup | No — `eventra-cli@2.0.7` scans `.svelte` files natively | `trackSveltePageView()` in `App.svelte`'s `<script>`; `trackFeature("svelte_direct_click")`; `on:click={() => trackFeature("svelte_inline_markup_click")}` |
| Declarative **`event="..."` template attribute** (same convention as Vue's `TrackedButton`) | **Yes** — this is genuinely plugin-exclusive | `<button event="svelte_button_click">`, plus one inside every Svelte block type: `{#if}/{:else if}/{:else}`, `{#each}`, `{#await}/{:then}/{:catch}`, `{#key}`, `<slot>` |

Since `cli-plugin-svelte@1.3.0` the interpolated string form `event="a-{b}"` (found here as `a-y`) and the `{event}` shorthand (found as `svelte_shorthand_attr_click`) are both read, closing the gap this plugin had compared with `cli-plugin-astro` up to 1.2.x.

| File | Role |
|------|------|
| `src/lib/tracker.ts` | SDK instance + `trackFeature()` wrapper |
| `src/lib/events.ts` | Event literals for the "centralize in `.ts`" convention — **CLI reads this either way** |
| `src/App.svelte` | Exercises both detection paths above |

---

## Project structure

```
svelte/
├── eventra.json
└── src/
    ├── lib/tracker.ts
    ├── lib/events.ts
    ├── lib/patterns.ts        # helpers for the tracker forms below
    ├── lib/TrackedName.svelte # a prop of any name sent to trackFeature
    └── App.svelte
```

---

## Run

```bash
pnpm dev:svelte
```

| Service | URL |
|---------|-----|
| App | http://localhost:3000 |
| SDK | http://localhost:4000/track |

---

## Eventra CLI

```json
{
  "plugins": ["@eventra_dev/cli-plugin-svelte"],
  "sinks": [{ "attribute": "data-analytics" }]
}
```

```bash
cd examples/frontend/svelte
export EVENTRA_API_KEY=test   # mock key; eventra.json has no apiKey (CLI 2.7.8+)
eventra sync                  # discover events and write them to eventra.json
eventra check                 # exit code 1 on drift (CI gate)
```

**Detected events:** `a-y`, `svelte_any_tracker`, `svelte_args_index`, `svelte_array_param`, `svelte_attribute_bound`, `svelte_attribute_click`, `svelte_await_catch_click`, `svelte_await_pending_click`, `svelte_await_then_click`, `svelte_button_click`, `svelte_cast_tracker`, `svelte_click`, `svelte_direct_click`, `svelte_dynamic_attr_resolved`, `svelte_each_click`, `svelte_else_click`, `svelte_elseif_click`, `svelte_hook_member`, `svelte_if_click`, `svelte_import_star`, `svelte_inline_markup_click`, `svelte_key_click`, `svelte_namespace_const`, `svelte_page_view`, `svelte_passed_tracker`, `svelte_props_any_name`, `svelte_shorthand_attr_click`, `svelte_slot_default_click`, `svelte_typed_event`

---

## Newer tracker forms (CLI 2.7.10 / 2.7.11, cli-plugin-svelte 1.3.5)

Written in `App.svelte` (`<script lang="ts">`, read through the plugin) and sent on load, except the last one, sent on click:

| Event | Form |
|---|---|
| `svelte_cast_tracker` | a tracking function behind a type cast: `const capture = makeCapture() as Capture` (CLI 2.7.10) |
| `svelte_passed_tracker` | the tracker handed to a function that writes the name: `reportMetric(capture, 3)` (CLI 2.7.10) |
| `svelte_hook_member` | a member of a call result with a declared type: `useAnalytics(): Analytics`, then `analytics.trackEvent(...)` (CLI 2.7.11) |
| `svelte_props_any_name` | a prop of any name that reaches a tracking call: `<TrackedName trackName="..." />` with `export let trackName` |

The example is on Svelte 4, so the prop is `export let`; the plugin reads Svelte 5 `let { trackName } = $props()` the same way. Type syntax in `<script lang="ts">` needs `vitePreprocess` in `vite.config.ts`.

---

## CLI 2.7.12 and SDK 2.3.0

Each of these sends a real event when the page loads, and `eventra sync` finds every name. Code: `src/lib/patterns.ts` (`runNewPatterns()`), `src/lib/AttributeButtons.svelte`.

| Event | Form |
|-------|------|
| `svelte_typed_event` | typed event names (SDK 2.3.0): `const typed = tracker as Eventra<PatternEvent>`, so `typed.track()` takes only the names of `PatternEvent`; the CLI reads the calls the same way |
| `svelte_array_param` | a wrapper that takes the name out of an array pattern, `function sendFirst([event, props])`, read at each call (CLI 2.7.12) |
| `svelte_args_index` | a wrapper that reads `args[0]` of a rest parameter, `function sendArgs(...args)` (CLI 2.7.12) |
| `svelte_namespace_const` | a constant inside a namespace, `PatternEvents.NAMESPACE` (CLI 2.7.12) |
| `svelte_import_star` | a constant read through `import * as PatternNames` (CLI 2.7.12). Only plain string constants: an object reached this way (`PatternNames.OBJ.key`) is not resolved yet (FINDINGS #23) |
| `svelte_any_tracker` | a tracking function handed on through a variable typed `any`, `const viaAny: any = reportAny; viaAny(capture)` (CLI 2.7.12) |
| `svelte_attribute_click` | `data-analytics="svelte_attribute_click"` in `src/lib/AttributeButtons.svelte`, read through the sink rule `{ "attribute": "data-analytics" }` in `eventra.json` (CLI 2.7.12, cli-plugin-svelte 1.3.6) |
| `svelte_attribute_bound` | the same attribute with a bound value, `data-analytics={svelteAttributeBoundName}` |

A delegated click listener sends the `data-analytics` value of whatever is clicked. The CLI cannot know that value at the listener, so it lists that line as a dynamic name; the two names themselves come from the attribute rule. They are not declared in `dynamicEvents`: a non-empty `dynamicEvents` would make `check --strict` skip every dynamic name, including the ones this example shows on purpose.

SDK 2.3.0 options in `src/lib/tracker.ts`:

| Option | Here |
|--------|------|
| `enabled` | `VITE_EVENTRA_ENABLED=false` makes a tracker that sends, stores and schedules nothing; tracking is on by default |
| `defaultProperties` | `{ example: "svelte" }` on every event; a property of the event itself wins |
| `setDefaultProperties()` | called from `App.svelte` on mount with the whole new object (it replaces the earlier one) |

**Pitfall (FINDINGS #24).** A bound value in a component whose `<script>` has no `import` is read in TypeScript's global scope. If two such components declare a variable with the same name (`const name = ...`), the bound value of one takes the other's value and its event is lost with no message. A component with any `import`, or a variable name no other component uses, is read correctly; `AttributeButtons` has both.

---

## Docs

https://eventra.dev/docs
