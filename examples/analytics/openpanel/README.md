# Eventra + OpenPanel (Vite + React)

![demo](./demo.gif)
<sub>Real session on eventra-cli 2.7.12: `sync` and `check` read events through the analytics `sinks` preset.</sub>

A Vite + React app using **@openpanel/web**: one shared `OpenPanel` client with `trackAttributes` on, a thin `trackEvent` wrapper, direct `op.track(...)` calls, `data-track` attributes and the `window.op("track", ...)` call form of the script snippet. eventra-cli 2.7.12 added the `openpanel` preset:

```json
{ "sinks": [{ "preset": "openpanel" }] }
```

| File | OpenPanel usage |
|------|-----------------|
| `src/lib/openpanel.ts` | `new OpenPanel({ trackAttributes: true, ... })`, a `window.op` for code written for the snippet, the `trackEvent()` wrapper |
| `src/lib/events.ts` | event names used through the wrapper |
| `src/components/Plans.tsx` | wrapper calls, `data-track="..."` on a button and a `data-track` spread written in place |
| `src/App.tsx` | a direct `op.track(...)`, `window.op("track", ...)`; `window.op("identify", ...)` is not an event |
| `src/lib/release-forms.ts`, `src/lib/pattern-names.ts` | an array parameter, a rest index, namespace and `import * as` constants, a tracker through `any` (below) |

```bash
pnpm dev:openpanel

cd examples/analytics/openpanel
export EVENTRA_API_KEY=test   # mock key; eventra.json has no apiKey
eventra sync              # 11 events
eventra check
```

`screen_view` is sent by the SDK itself (`trackScreenViews`) and is not named in the code, so it is not in `eventra.json`. The client sends to `http://localhost:4000/openpanel`, which the local mock server does not serve: the example shows what the CLI reads, not OpenPanel delivery.

## What the openpanel preset reads

| Form | Event |
|------|-------|
| `op.track("...")` on a client from an `@openpanel/*` package, also inside a wrapper | `openpanel_docs_opened`, `openpanel_plan_viewed`, `openpanel_plan_chosen` |
| `window.op("track", "...")`, the call form of the script snippet (`init`, `identify` and other commands are not events) | `openpanel_contact_clicked` |
| `data-track="..."` on any tag; `trackAttributes` sends it when a `<button>` or `<a>` is clicked | `openpanel_billing_toggled` |
| `data-track` inside a spread written in place, `{...(annual ? { "data-track": "..." } : {})}` | `openpanel_annual_faq_opened` |

`useOpenPanel()` from `@openpanel/nextjs` (also renamed, `const { track: send } = useOpenPanel()`) is read the same way. With the Vue, Svelte, Astro or Angular plugin, `data-track` in templates is read too.

## Forms read since eventra-cli 2.7.12

`src/lib/release-forms.ts` (the "CLI 2.7.12 forms" button) sends five more events:

| Form | Event |
|------|-------|
| the event name taken out of an array parameter (`function sendFirst([name, props])`), read at each call | `openpanel_array_param_used` |
| an index of a rest parameter (`(...args) => op.track(args[0])`) | `openpanel_rest_index_used` |
| a constant inside a namespace (`PatternEvents.NAMESPACE`) | `openpanel_namespace_const_used` |
| a constant of a module imported as `import * as PatternNames` | `openpanel_import_star_const_used` |
| a tracking function handed to another function through a variable typed `any` (`const later: any = reportLater; later(track)`) | `openpanel_any_tracker_used` |

Only a plain string constant inside a namespace is read: an object (`PatternEvents.OBJ.name`), also through `import * as`, is still reported as a dynamic name.

## eventra init

`eventra init` offers the preset from the package and from the script tag (checked with `init --yes` on copies of this example):

```
Found analytics in package.json: @openpanel/web
sinks: openpanel
```

```
Found analytics loaded by a script tag: openpanel (index.html)
sinks: openpanel
```

The second is a page with `<script src="https://openpanel.dev/op1.js" defer async></script>` and no package. A self-hosted copy of `op1.js` is not recognised: add the preset to `sinks` yourself.
