# Eventra + Vercel Edge

![demo](./demo.gif)
<sub>Real session on eventra-cli 2.8.0 / eventra-sdk 2.3.1: `sync`, `check`, detected events, and an SDK call reaching the mock server.</sub>

Vercel Edge (Next.js API route) + **Eventra SDK** + **Eventra CLI**.

Events in `app/api/track/route.ts` — plain TypeScript, full CLI support.

For App Router pages, see the [Next.js example](../../frontend/next).

---

## Project structure

```
vercel/
├── eventra.json
├── lib/tracking.ts
└── app/api/track/route.ts
```

---

## Run

```bash
pnpm dev:vercel
```

| Service | URL |
|---------|-----|
| App | http://localhost:3000 |
| SDK | http://localhost:4000/track |

---

## Eventra CLI

```bash
cd examples/runtimes/vercel
export EVENTRA_API_KEY=test   # mock key; eventra.json has no apiKey
eventra sync                  # discover events and write them to eventra.json
eventra check                 # exit code 1 on drift (CI gate)
```

**Detected events:** `vercel_any_tracker`, `vercel_api_hit`, `vercel_args_index`, `vercel_array_param`, `vercel_cast_tracker`, `vercel_hook_member`, `vercel_import_star`, `vercel_namespace_const`, `vercel_passed_tracker`, `vercel_request`, `vercel_typed_event`, `vercel_with_request`

## Tracking functions handed around (eventra-cli 2.7.10, 2.7.11)

`lib/tracking.ts` is called on every request to `/api/track`: a track function behind a type cast (`vercel_cast_tracker`), the same function handed to another function that names the event (`vercel_passed_tracker`), and a member of a factory result whose type is declared (`getRequestAnalytics(tracker): RequestAnalytics`, then `analytics.trackEvent(...)`, `vercel_hook_member`). eventra-cli 2.7.5 found none of the three.

## New in eventra-sdk 2.3.0 and eventra-cli 2.7.12

Tracker options (`app/api/track/route.ts`):

| Option | What it does here |
|---|---|
| `enabled: process.env.EVENTRA_ENABLED !== "false"` | `EVENTRA_ENABLED=false` makes a tracker that sends nothing and keeps nothing (no timer, no exit listeners); every method still works |
| `defaultProperties: { example: "vercel" }` | added to every event; a property of the event itself with the same name wins |

The route awaits `tracker.flush()` before it answers and returns the result: `{"ok":true,"delivered":12,"pending":0}`. A function on Vercel can be frozen once it returns; `waitUntil(tracker.flush())` from `@vercel/functions` is the other way. `setDefaultProperties()` replaces the earlier defaults, so it is given the whole set.

`lib/tracking.ts` sends six more events (on every request to `/api/track`):

| Event | Form |
|---|---|
| `vercel_typed_event` | typed event names: the one tracker cast to `Eventra<PatternEvent>`, so a name outside the union is a compile error (sdk 2.3.0) |
| `vercel_array_param` | a name taken out of an array parameter: `function sendFirst([event, properties])` (cli 2.7.12) |
| `vercel_args_index` | an index of a rest parameter: `function sendArgs(...args)` with `tracker.track(args[0], ...)` (cli 2.7.12) |
| `vercel_namespace_const` | a constant inside a namespace: `PatternEvents.NAMESPACE` (cli 2.7.12) |
| `vercel_import_star` | a constant of a module imported as `import * as PatternNames` (cli 2.7.12) |
| `vercel_any_tracker` | a tracking function handed on through a variable typed `any`: `const viaAny: any = reportThroughAny; viaAny(...)` (cli 2.7.12) |

A string constant in a namespace or an `import * as` module is read; an object kept there (`PatternEvents.Names.checkout`) is not yet, and is listed as a dynamic name ([FINDINGS #23](../../../docs/FINDINGS.md)).

## Next.js 15 `cookies()` (eventra-sdk 2.2.3)

The route sends `vercel_with_request` with `tracker.withRequest(await cookies(), "vercel_user")`: the SDK reads the visitor's anonymous id from the `eventra_aid` cookie of the awaited store. `cookies()` returns a Promise in Next.js 15; passed without `await` the id is not read, and since eventra-sdk 2.2.3 the SDK prints one warning per process saying so. Checked with `curl -H "Cookie: eventra_aid=anon_testvisitor1234" localhost:3000/api/track`: the event reached the mock server with `userId` and `anonymousId`.


---

## Docs

https://eventra.dev/docs
