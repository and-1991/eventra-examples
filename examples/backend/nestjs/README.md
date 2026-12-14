# Eventra + NestJS

![demo](./demo.gif)
<sub>Real session on eventra-cli 2.8.0 / eventra-sdk 2.3.1: `sync`, `check`, detected events, and an SDK call reaching the mock server.</sub>

NestJS + **Eventra SDK** + **Eventra CLI**.

Tracking in `.ts` via `TrackerService` and interceptor — CLI resolves `this.tracker.track()` through the service layer.

---

## Project structure

```
nestjs/
├── eventra.json
└── src/tracker/
    ├── tracker.service.ts
    └── tracking.interceptor.ts
```

---

## Run

```bash
pnpm dev:nest
```

| Service | URL |
|---------|-----|
| Server | http://localhost:3000 |
| SDK | http://localhost:4000/track |

---

## Tracking functions handed around

`src/tracker/patterns.service.ts` sends three more events (on every `GET /`), each written in a form the CLI reads since 2.7.10 / 2.7.11:

| Event | Form |
|---|---|
| `nestjs_cast_tracker` | a tracking function kept behind a type cast: `const send = makeSender() as Send` (cli 2.7.10) |
| `nestjs_passed_tracker` | a tracking function handed to another function that writes the name itself: `reportPatterns({ send })` (cli 2.7.10) |
| `nestjs_hook_member` | a member of a call result with a declared type: `getAnalytics(): Analytics`, then `analytics.trackEvent(...)` (cli 2.7.11) |

`eventra sync` lists all three in `eventra.json`.

## New in eventra-sdk 2.3.0 and eventra-cli 2.7.12

Tracker options (`src/tracker/tracker.service.ts`):

| Option | What it does here |
|---|---|
| `enabled: process.env.EVENTRA_ENABLED !== "false"` | `EVENTRA_ENABLED=false` makes a tracker that sends nothing and keeps nothing (no timer, no exit listeners); every method still works |
| `defaultProperties: { example: "nestjs" }` | added to every event; a property of the event itself with the same name wins |

`TrackerService.onModuleInit()` calls `setDefaultProperties({ example, runtime })`; `onApplicationShutdown()` (enabled by `app.enableShutdownHooks()` in `src/main.ts`) logs `const { delivered, pending } = await this.tracker.flush()`. `setDefaultProperties()` replaces the earlier defaults, so it is given the whole set.

`src/tracker/patterns.service.ts` sends six more events (on every `GET /`):

| Event | Form |
|---|---|
| `nestjs_typed_event` | typed event names: the one tracker cast to `Eventra<PatternEvent>`, so a name outside the union is a compile error (sdk 2.3.0) |
| `nestjs_array_param` | a name taken out of an array parameter: `function sendFirst([event, properties])` (cli 2.7.12) |
| `nestjs_args_index` | an index of a rest parameter: `function sendArgs(...args)` with `tracker.track(args[0], ...)` (cli 2.7.12) |
| `nestjs_namespace_const` | a constant inside a namespace: `PatternEvents.NAMESPACE` (cli 2.7.12) |
| `nestjs_import_star` | a constant of a module imported as `import * as PatternNames` (cli 2.7.12) |
| `nestjs_any_tracker` | a tracking function handed on through a variable typed `any`: `const viaAny: any = reportThroughAny; viaAny(...)` (cli 2.7.12) |

A string constant in a namespace or an `import * as` module is read; an object kept there (`PatternEvents.Names.checkout`) is not yet, and is listed as a dynamic name ([FINDINGS #23](../../../docs/FINDINGS.md)).

## Eventra CLI

```bash
cd examples/backend/nestjs
export EVENTRA_API_KEY=test   # mock key; eventra.json keeps "apiKey": ""
eventra sync                  # discover events and write them to eventra.json
eventra check                 # exit code 1 on drift (CI gate)
```

**Detected events:** `nestjs_any_tracker`, `nestjs_args_index`, `nestjs_array_param`, `nestjs_cast_tracker`, `nestjs_home`, `nestjs_hook_member`, `nestjs_import_star`, `nestjs_namespace_const`, `nestjs_passed_tracker`, `nestjs_request`, `nestjs_response`, `nestjs_typed_event`

---

## Docs

https://eventra.dev/docs
