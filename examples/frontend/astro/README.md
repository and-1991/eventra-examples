# Eventra + Astro

![demo](./demo.gif)
<sub>Real session on eventra-cli 2.7.12 / eventra-sdk 2.3.0: `sync`, `check`, detected events, and an SDK call reaching the mock server.</sub>

Astro + **Eventra SDK** + **Eventra CLI** + **@eventra_dev/cli-plugin-astro**.

---

## CLI and Astro

`@eventra_dev/cli-plugin-astro` parses the **frontmatter fence** (`---`) of `.astro` files with the real Astro compiler — required, not optional: a `trackFeature(...)` call there is only picked up by `sync` with the plugin registered (verified live via A/B test — see the root README's [Svelte & Astro via CLI plugins](../../../README.md#svelte--astro-via-cli-plugins) section).

| Path | Detected? |
|------|-----------|
| `trackFeature(...)` in the frontmatter fence | Yes, with the plugin |
| Declarative `event="..."` / `event={expr}` / `{event}` shorthand template attribute — any tag, including inside `{cond && <div event="...">}` and `.map()` | Yes, with the plugin |
| `trackFeature(...)` inside a `<script>` tag in the file's **body markup** (not the frontmatter) | **Scanned since `cli-plugin-astro@1.3.0`** (verified); up to 1.2.x it was unscanned, same as plain `.html` |

One documentation gap found and **fixed upstream in `cli-plugin-astro@1.0.1`**: an earlier README revision showed `` event=`a-${b}` `` (no braces) as valid interpolation syntax, but it was silently ignored as written — the working form needs braces: `` event={`a-${b}`} ``. The plugin's README now documents this explicitly as unsupported-by-design; both forms are still exercised live in this example (see `astro_interp_z`, resolved via the braced form).

| File | Role |
|------|------|
| `src/lib/tracker.ts` | SDK instance + `trackFeature()` wrapper |
| `src/events.ts` | Event literals for the "centralize in `.ts`" convention |
| `src/client.ts` | Browser entry — imports from `events.ts`, used by the body `<script>` path (body scripts are scanned since plugin 1.3.0, so this indirection is no longer required) |
| `src/pages/index.astro` | Frontmatter direct call + the full `event="..."` template-attribute matrix (literal, dynamic, shorthand, conditional, `.map()`, edge cases) |

---

## Project structure

```
astro/
├── eventra.json
└── src/
    ├── lib/tracker.ts
    ├── lib/patterns.ts            # helpers for the tracker forms below
    ├── events.ts
    ├── client.ts
    ├── components/
    │   └── TrackedButton.astro    # Astro.props of any name sent to trackFeature
    └── pages/
        └── index.astro
```

---

## Run

```bash
pnpm dev:astro
```

| Service | URL |
|---------|-----|
| App | http://localhost:3000 |
| SDK | http://localhost:4000/track |

---

## Eventra CLI

```json
{
  "plugins": ["@eventra_dev/cli-plugin-astro"],
  "sinks": [{ "attribute": "data-analytics" }]
}
```

```bash
cd examples/frontend/astro
export EVENTRA_API_KEY=test   # mock key; eventra.json has no apiKey (CLI 2.7.8+)
eventra sync                  # discover events and write them to eventra.json
eventra check                 # exit code 1 on drift (CI gate)
```

**Detected events:** `astro_any_tracker`, `astro_args_index`, `astro_array_param`, `astro_attribute_bound`, `astro_attribute_click`, `astro_button_click`, `astro_cast_tracker`, `astro_click`, `astro_conditional_click`, `astro_define_vars`, `astro_dynamic_resolved`, `astro_frontmatter_view`, `astro_hook_member`, `astro_import_star`, `astro_interp_z`, `astro_map_item_click`, `astro_namespace_const`, `astro_page_view`, `astro_passed_tracker`, `astro_props_any_name`, `astro_shorthand_event`, `astro_typed_event`

---

## Newer tracker forms (CLI 2.7.10 / 2.7.11, cli-plugin-astro 1.3.5)

| Event | Where | Form |
|---|---|---|
| `astro_cast_tracker` | `index.astro` frontmatter | a tracking function behind a type cast: `const capture = makeCapture() as Capture` (CLI 2.7.10) |
| `astro_passed_tracker` | `index.astro` frontmatter | the tracker handed to a function that writes the name: `reportMetric(capture, 3)` (CLI 2.7.10) |
| `astro_hook_member` | `index.astro` frontmatter | a member of a call result with a declared type: `useAnalytics(): Analytics`, then `analytics.trackEvent(...)` (CLI 2.7.11) |
| `astro_props_any_name` | `TrackedButton.astro` frontmatter | a prop of any name read from `Astro.props` and tracked; the caller's literal is the event |
| `astro_define_vars` | `index.astro` template | a `<script define:vars={{ defineVarsName }}>` without imports; the plugin reads it in the frontmatter's scope |

The frontmatter runs on the server (per request in `astro dev`, once at `astro build`), so the first four are sent from Node, not from the browser. `astro_define_vars` is sent by the browser: the inline script calls the `trackFeature` global that `client.ts` sets.

---

## CLI 2.7.12 and SDK 2.3.0

Each of these sends a real event when the page loads, and `eventra sync` finds every name. Code: `src/lib/patterns.ts` (`runNewPatterns()`), `src/pages/index.astro`.

| Event | Form |
|-------|------|
| `astro_typed_event` | typed event names (SDK 2.3.0): `const typed = tracker as Eventra<PatternEvent>`, so `typed.track()` takes only the names of `PatternEvent`; the CLI reads the calls the same way |
| `astro_array_param` | a wrapper that takes the name out of an array pattern, `function sendFirst([event, props])`, read at each call (CLI 2.7.12) |
| `astro_args_index` | a wrapper that reads `args[0]` of a rest parameter, `function sendArgs(...args)` (CLI 2.7.12) |
| `astro_namespace_const` | a constant inside a namespace, `PatternEvents.NAMESPACE` (CLI 2.7.12) |
| `astro_import_star` | a constant read through `import * as PatternNames` (CLI 2.7.12). Only plain string constants: an object reached this way (`PatternNames.OBJ.key`) is not resolved yet (FINDINGS #23) |
| `astro_any_tracker` | a tracking function handed on through a variable typed `any`, `const viaAny: any = reportAny; viaAny(capture)` (CLI 2.7.12) |
| `astro_attribute_click` | `data-analytics="astro_attribute_click"` in `src/pages/index.astro`, read through the sink rule `{ "attribute": "data-analytics" }` in `eventra.json` (CLI 2.7.12, cli-plugin-astro 1.3.6) |
| `astro_attribute_bound` | the same attribute with a bound value, `data-analytics={astroAttributeBoundName}` |

A delegated click listener sends the `data-analytics` value of whatever is clicked. The CLI cannot know that value at the listener, so it lists that line as a dynamic name; the two names themselves come from the attribute rule. They are not declared in `dynamicEvents`: a non-empty `dynamicEvents` would make `check --strict` skip every dynamic name, including the ones this example shows on purpose.

SDK 2.3.0 options in `src/lib/tracker.ts`:

| Option | Here |
|--------|------|
| `enabled` | `PUBLIC_EVENTRA_ENABLED=false` makes a tracker that sends, stores and schedules nothing; tracking is on by default |
| `defaultProperties` | `{ example: "astro" }` on every event; a property of the event itself wins |
| `setDefaultProperties()` | called from `src/client.ts` in the browser with the whole new object (it replaces the earlier one) |

---

## Docs

https://eventra.dev/docs
