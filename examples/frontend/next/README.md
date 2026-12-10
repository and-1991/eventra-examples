# Eventra + Next.js

![demo](./demo.gif)
<sub>Real session on eventra-cli 2.7.12 / eventra-sdk 2.3.0: `sync`, `check`, detected events, and an SDK call reaching the mock server.</sub>

Next.js App Router + **Eventra SDK** + **Eventra CLI**.

---

## CLI and Next.js

`app/page.tsx` is scannable (`.tsx`), but event literals are centralized in `lib/events.ts` — recommended for any App Router project.

| File | Role |
|------|------|
| `lib/events.ts` | Event literals — **primary CLI source** |
| `lib/tracker.ts` | SDK + `trackFeature()` |
| `app/page.tsx` | Client component — calls helpers only |

---

## Project structure

```
next/
├── eventra.json
├── lib/
│   ├── tracker.ts          # browser tracker, kept on globalThis
│   ├── server-tracker.ts   # tracker for route handlers
│   ├── events.ts
│   ├── patterns.tsx        # tracking forms the CLI reads, see below
│   └── pattern-names.ts    # read through import * as
└── app/
    ├── page.tsx
    └── api/visit/route.ts  # withRequest(await cookies()), flush() result
```

---

## Run

```bash
pnpm dev:next
```

| Service | URL |
|---------|-----|
| App | http://localhost:3000 |
| SDK | http://localhost:4000/track |

---

## Tracking forms (CLI 2.7.10 / 2.7.11)

Each of these sends a real event when the page loads, and `eventra sync` finds every name. Code: `lib/patterns.tsx`, called from the page.

| Event | Form |
|-------|------|
| `next_cast_tracker` | a tracking function behind a type cast, `const capture = useCapture() as Capture` (CLI 2.7.10) |
| `next_passed_tracker` | a tracking function handed to another function that writes the name itself, `reportMetric(capture, 5)` (CLI 2.7.10) |
| `next_hook_member` | a member of a call result whose type is declared, `const analytics = useAnalytics(); analytics.trackEvent(...)` with `useAnalytics(): Analytics` (CLI 2.7.11) |
| `next_callback_prop` | a callback prop the child calls with its own tracker (CLI 2.7.10) |
| `next_with_request` | server side, `app/api/visit/route.ts`: `serverTracker.withRequest(await cookies(), "demo-user").track(...)`; the page calls `/api/visit` on load. In Next.js 15 `cookies()` returns a Promise and must be awaited; SDK 2.2.3 warns once when it gets the Promise. `EVENTRA_ENDPOINT` overrides the server tracker's endpoint |

---

## Newer forms (CLI 2.7.12, SDK 2.3.0)

Each of these sends a real event on load (the attribute on click), and `eventra sync` finds every name. Code: `lib/patterns.tsx` and `lib/pattern-names.ts`.

| Event | Form |
|-------|------|
| `next_array_param` | a wrapper that takes its name out of an array pattern, `sendFirst([event, props])` called as `sendFirst(["next_array_param", {...}])` (CLI 2.7.12) |
| `next_args_index` | a wrapper that reads an index of its rest parameter, `(...args) => tracker.track(args[0])` (CLI 2.7.12) |
| `next_namespace_const` | a constant inside a namespace, `namespace PatternEvents { export const NAMESPACE = "..." }` (CLI 2.7.12; a plain string: an object inside a namespace is not read) |
| `next_import_star` | a constant of a module imported as `import * as PatternNames` (CLI 2.7.12) |
| `next_any_tracker` | a tracking function handed on through a variable typed `any`, `const viaAny: any = reportAny; viaAny({ send })` (CLI 2.7.12) |
| `next_typed_event` | typed event names, `tracker as Eventra<PatternEvent>`: `track()` then accepts only the listed names (SDK 2.3.0) |
| `next_attribute_click` | `data-analytics="next_attribute_click"` on a button rendered by `Patterns`, read through the `sinks` rule `{ "attribute": "data-analytics" }` (CLI 2.7.12); one delegated click listener sends the attribute's value |

The tracker is created with `enabled: NEXT_PUBLIC_EVENTRA_ENABLED !== "false"` (SDK 2.3.0: `false` makes a tracker that sends and stores nothing, every method still safe to call) and `defaultProperties: { example: "..." }`, added to every event. After the patterns run, `tracker.setDefaultProperties(...)` replaces them for the events that follow.

The listener's `tracker.track(name)` cannot be resolved from the code, so `sync` lists that line as a dynamic name; `next_attribute_click` itself comes from the attribute rule. It is not declared in `dynamicEvents`: a non-empty `dynamicEvents` would make `check --strict` skip every dynamic name, including the ones this example shows on purpose.

The browser tracker in `lib/tracker.ts` is kept on `globalThis` (`g.__eventra ??= new Eventra(...)`), as the SDK README recommends for anything with hot reload. The route `app/api/visit/route.ts` reads the result of `flush()` (SDK 2.3.0): `const { delivered, pending } = await serverTracker.flush()` and returns both, `{"ok":true,"delivered":1,"pending":0}` against the mock server.

---

## Eventra CLI

```bash
cd examples/frontend/next
export EVENTRA_API_KEY=test   # mock key; eventra.json has no apiKey
eventra sync                  # discover events and write them to eventra.json
eventra check                 # exit code 1 on drift (CI gate)
```

**Detected events:** `next_any_tracker`, `next_args_index`, `next_array_param`, `next_attribute_click`, `next_callback_prop`, `next_cast_tracker`, `next_click`, `next_hook_member`, `next_import_star`, `next_namespace_const`, `next_page_view`, `next_passed_tracker`, `next_typed_event`, `next_with_request`

---

## Docs

https://eventra.dev/docs
