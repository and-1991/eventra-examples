# Eventra + Cloudflare Workers

![demo](./demo.gif)
<sub>Real session on eventra-cli 2.8.0 / eventra-sdk 2.3.1: `sync`, `check`, detected events, and an SDK call reaching the mock server.</sub>

Cloudflare Workers + **Eventra SDK** + **Eventra CLI**.

Edge worker — all events in `src/*.ts` (no framework SFC).

---

## Project structure

```
cloudflare/
├── eventra.json
└── src/
    ├── index.ts
    ├── test.ts
    └── tracking.ts
```

---

## Run

```bash
pnpm test:cf
```

SDK: http://localhost:4000/track

---

## Eventra CLI

```bash
cd examples/runtimes/cloudflare
export EVENTRA_API_KEY=test   # mock key; eventra.json has no apiKey
eventra sync                  # discover events and write them to eventra.json
eventra check                 # exit code 1 on drift (CI gate)
```

**Detected events:** `cloudflare_after_timeout`, `cloudflare_any_tracker`, `cloudflare_args_index`, `cloudflare_array_param`, `cloudflare_cast_tracker`, `cloudflare_hook_member`, `cloudflare_import_star`, `cloudflare_namespace_const`, `cloudflare_passed_tracker`, `cloudflare_request`, `cloudflare_test`, `cloudflare_typed_event`

## Tracking functions handed around (eventra-cli 2.7.10, 2.7.11)

`src/tracking.ts` is called on every request (and by `src/test.ts`): a track function behind a type cast (`cloudflare_cast_tracker`), the same function handed to another function that names the event (`cloudflare_passed_tracker`), and a member of a factory result whose type is declared (`getRequestAnalytics(tracker): RequestAnalytics`, then `analytics.trackEvent(...)`, `cloudflare_hook_member`). eventra-cli 2.7.5 found none of the three.


---

## New in eventra-sdk 2.3.0 and eventra-cli 2.7.12

Tracker options (`src/index.ts` and `src/test.ts`):

| Option | What it does here |
|---|---|
| `enabled: process.env.EVENTRA_ENABLED !== "false"` | `EVENTRA_ENABLED=false` makes a tracker that sends nothing and keeps nothing (no timer, no exit listeners); every method still works |
| `defaultProperties: { example: "cloudflare" }` | added to every event; a property of the event itself with the same name wins |

The Worker hands the flush to `ctx.waitUntil(tracker.flush().then(...))`, so the response is not held back; since sdk 2.3.0 the batching timer on Workers starts with the first event, so the tracker can stay at module level. `src/test.ts` calls `setDefaultProperties({ example, runtime })` and ends with `await tracker.flush()`. `setDefaultProperties()` replaces the earlier defaults, so it is given the whole set.

`src/tracking.ts` sends six more events (on every request and in `src/test.ts`):

| Event | Form |
|---|---|
| `cloudflare_typed_event` | typed event names: the one tracker cast to `Eventra<PatternEvent>`, so a name outside the union is a compile error (sdk 2.3.0) |
| `cloudflare_array_param` | a name taken out of an array parameter: `function sendFirst([event, properties])` (cli 2.7.12) |
| `cloudflare_args_index` | an index of a rest parameter: `function sendArgs(...args)` with `tracker.track(args[0], ...)` (cli 2.7.12) |
| `cloudflare_namespace_const` | a constant inside a namespace: `PatternEvents.NAMESPACE` (cli 2.7.12) |
| `cloudflare_import_star` | a constant of a module imported as `import * as PatternNames` (cli 2.7.12) |
| `cloudflare_any_tracker` | a tracking function handed on through a variable typed `any`: `const viaAny: any = reportThroughAny; viaAny(...)` (cli 2.7.12) |

A string constant in a namespace or an `import * as` module is read; an object kept there (`PatternEvents.Names.checkout`) is not yet, and is listed as a dynamic name ([FINDINGS #23](../../../docs/FINDINGS.md)).

## Docs

https://eventra.dev/docs
