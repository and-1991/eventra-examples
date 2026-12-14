# Eventra + Express

![demo](./demo.gif)
<sub>Real session on eventra-cli 2.8.0 / eventra-sdk 2.3.1: `sync`, `check`, detected events, and an SDK call reaching the mock server.</sub>

Express + **Eventra SDK** + **Eventra CLI**.

Backend code is plain TypeScript, read by the CLI with no plugin. Vue, Svelte, Astro and Angular need a plugin: see the [compatibility matrix](../../../README.md#compatibility-matrix).

---

## Project structure

```
express/
├── eventra.json
├── services/tracker.ts
├── middleware/tracking.middleware.ts
└── routes/index.ts
```

---

## Run

```bash
pnpm dev:express
```

| Service | URL |
|---------|-----|
| Server | http://localhost:3000 |
| SDK | http://localhost:4000/track |

---

## Tracking functions handed around

`services/patterns.ts` sends three more events (on every `GET /`), each written in a form the CLI reads since 2.7.10 / 2.7.11:

| Event | Form |
|---|---|
| `express_cast_tracker` | a tracking function kept behind a type cast: `const send = makeSender() as Send` (cli 2.7.10) |
| `express_passed_tracker` | a tracking function handed to another function that writes the name itself: `reportPatterns({ send })` (cli 2.7.10) |
| `express_hook_member` | a member of a call result with a declared type: `getAnalytics(): Analytics`, then `analytics.trackEvent(...)` (cli 2.7.11) |

`eventra sync` lists all three in `eventra.json`.

## New in eventra-sdk 2.3.0 and eventra-cli 2.7.12

Tracker options (`services/tracker.ts`):

| Option | What it does here |
|---|---|
| `enabled: process.env.EVENTRA_ENABLED !== "false"` | `EVENTRA_ENABLED=false` makes a tracker that sends nothing and keeps nothing (no timer, no exit listeners); every method still works |
| `defaultProperties: { example: "express" }` | added to every event; a property of the event itself with the same name wins |

`src/index.ts` calls `tracker.setDefaultProperties({ example, runtime })` at startup. `setDefaultProperties()` replaces the earlier defaults, so it is given the whole set.

`services/patterns.ts` sends six more events (on every `GET /`):

| Event | Form |
|---|---|
| `express_typed_event` | typed event names: the one tracker cast to `Eventra<PatternEvent>`, so a name outside the union is a compile error (sdk 2.3.0) |
| `express_array_param` | a name taken out of an array parameter: `function sendFirst([event, properties])` (cli 2.7.12) |
| `express_args_index` | an index of a rest parameter: `function sendArgs(...args)` with `tracker.track(args[0], ...)` (cli 2.7.12) |
| `express_namespace_const` | a constant inside a namespace: `PatternEvents.NAMESPACE` (cli 2.7.12) |
| `express_import_star` | a constant of a module imported as `import * as PatternNames` (cli 2.7.12) |
| `express_any_tracker` | a tracking function handed on through a variable typed `any`: `const viaAny: any = reportThroughAny; viaAny(...)` (cli 2.7.12) |

A string constant in a namespace or an `import * as` module is read; an object kept there (`PatternEvents.Names.checkout`) is not yet, and is listed as a dynamic name ([FINDINGS #23](../../../docs/FINDINGS.md)).

## Eventra CLI

```bash
cd examples/backend/express
export EVENTRA_API_KEY=test   # mock key; eventra.json keeps "apiKey": ""
eventra sync                  # discover events and write them to eventra.json
eventra check                 # exit code 1 on drift (CI gate)
```

**Detected events:** `express_any_tracker`, `express_args_index`, `express_array_param`, `express_cast_tracker`, `express_home`, `express_hook_member`, `express_import_star`, `express_namespace_const`, `express_passed_tracker`, `express_request`, `express_typed_event`

---

## Docs

https://eventra.dev/docs
