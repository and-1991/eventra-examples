# Eventra + Fastify

![demo](./demo.gif)
<sub>Real session on eventra-cli 2.8.0 / eventra-sdk 2.3.1: `sync`, `check`, detected events, and an SDK call reaching the mock server.</sub>

Fastify + **Eventra SDK** + **Eventra CLI**.

TypeScript-only — use **static imports** in `app.ts` so CLI follows the plugin graph (dynamic `import()` is not tracked).

---

## Project structure

```
fastify/
├── eventra.json
└── src/
    ├── app.ts
    ├── services/tracker.ts
    ├── plugins/tracking.plugin.ts
    └── routes/index.ts
```

---

## Run

```bash
pnpm dev:fastify
```

| Service | URL |
|---------|-----|
| Server | http://localhost:3000 |
| SDK | http://localhost:4000/track |

---

## Tracking functions handed around

`src/services/patterns.ts` sends three more events (on every `GET /`), each written in a form the CLI reads since 2.7.10 / 2.7.11:

| Event | Form |
|---|---|
| `fastify_cast_tracker` | a tracking function kept behind a type cast: `const send = makeSender() as Send` (cli 2.7.10) |
| `fastify_passed_tracker` | a tracking function handed to another function that writes the name itself: `reportPatterns({ send })` (cli 2.7.10) |
| `fastify_hook_member` | a member of a call result with a declared type: `getAnalytics(): Analytics`, then `analytics.trackEvent(...)` (cli 2.7.11) |

`eventra sync` lists all three in `eventra.json`.

## New in eventra-sdk 2.3.0 and eventra-cli 2.7.12

Tracker options (`src/services/tracker.ts`):

| Option | What it does here |
|---|---|
| `enabled: process.env.EVENTRA_ENABLED !== "false"` | `EVENTRA_ENABLED=false` makes a tracker that sends nothing and keeps nothing (no timer, no exit listeners); every method still works |
| `defaultProperties: { example: "fastify" }` | added to every event; a property of the event itself with the same name wins |

`src/plugins/tracker.plugin.ts` calls `tracker.setDefaultProperties({ example, runtime })` when the plugin loads, and the `onClose` hook in `src/app.ts` logs `const { delivered, pending } = await tracker.flush()`. `setDefaultProperties()` replaces the earlier defaults, so it is given the whole set.

`src/services/patterns.ts` sends six more events (on every `GET /`):

| Event | Form |
|---|---|
| `fastify_typed_event` | typed event names: the one tracker cast to `Eventra<PatternEvent>`, so a name outside the union is a compile error (sdk 2.3.0) |
| `fastify_array_param` | a name taken out of an array parameter: `function sendFirst([event, properties])` (cli 2.7.12) |
| `fastify_args_index` | an index of a rest parameter: `function sendArgs(...args)` with `tracker.track(args[0], ...)` (cli 2.7.12) |
| `fastify_namespace_const` | a constant inside a namespace: `PatternEvents.NAMESPACE` (cli 2.7.12) |
| `fastify_import_star` | a constant of a module imported as `import * as PatternNames` (cli 2.7.12) |
| `fastify_any_tracker` | a tracking function handed on through a variable typed `any`: `const viaAny: any = reportThroughAny; viaAny(...)` (cli 2.7.12) |

A string constant in a namespace or an `import * as` module is read; an object kept there (`PatternEvents.Names.checkout`) is not yet, and is listed as a dynamic name ([FINDINGS #23](../../../docs/FINDINGS.md)).

## Eventra CLI

```bash
cd examples/backend/fastify
export EVENTRA_API_KEY=test   # mock key; eventra.json keeps "apiKey": ""
eventra sync                  # discover events and write them to eventra.json
eventra check                 # exit code 1 on drift (CI gate)
```

**Detected events:** `fastify_any_tracker`, `fastify_args_index`, `fastify_array_param`, `fastify_cast_tracker`, `fastify_home`, `fastify_hook_member`, `fastify_import_star`, `fastify_namespace_const`, `fastify_passed_tracker`, `fastify_request`, `fastify_response`, `fastify_typed_event`

---

## Docs

https://eventra.dev/docs
