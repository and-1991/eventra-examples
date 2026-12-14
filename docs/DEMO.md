# Demo: what the CLI does

![demo](../assets/demo.gif)

The GIF replays a real session (commands and output captured from actual runs on 2026-12-14, then rendered to frames). Flow (run on a throw-away copy of the example, the real files are untouched): `sync` finds 27 events → add a `<TrackedButton>` → `sync` finds 28 → remove it → `check` exits 1 on the stale event → `sync && check` is green → SDK call reaches the mock server (`TRACK HIT`).

Real, unedited output captured on **eventra-cli 2.8.0 + cli-plugin-vue 1.3.8** (2026-12-14), from a copy of `examples/frontend/vue`. The one dynamic name is the attribute click listener in `AttributeButtons.vue`, which the Vue example leaves undeclared on purpose:

```text
$ eventra sync
Scanning...
Found 27 events, 9 function wrappers

Dynamic event names:
~ src/components/AttributeButtons.vue:15 tracker.track(...) [call: the result of a call]

Inside a wrapper (each caller is checked on its own):
~ src/components/SectionView.vue:10 trackFeature(...)
~ src/components/TrackedButton.vue:7 trackFeature(...)
~ src/components/TsxSection.vue:9 trackFeature(...)
~ template of src/fixtures/DynamicEvents.vue: trackFeature(...)
~ template of src/fixtures/DynamicEvents.vue: event="unresolvedEvent"
~ src/patterns.ts:10 tracker.track(...)
~ src/patterns.ts:18 tracker.track(...)
~ src/patterns.ts:34 tracker.track(...)
~ src/patterns.ts:39 tracker.track(...)
~ src/tracker.ts:20 tracker.track(...)
The scan was not clean: 1 dynamic event name.

$ eventra check
    "vue_demo_new",
```

Notes:
- `sync` writes the discovered event list into `eventra.json`; `check` exits `1` on drift, so it works as a CI gate.
- Since cli 2.6.0 the `~` lines under "Inside a wrapper" are forwarding calls of wrappers (their callers are checked on their own). Real computed names are listed separately, each with a reason such as `[env: ...]` or `[variable: ...]`; see [CLI-LIMITATIONS.md](./CLI-LIMITATIONS.md). `check` prints `All good` only for a clean scan; otherwise it prints `No drift, but the scan was not clean`.
- Run it yourself: `export EVENTRA_API_KEY=test && cd examples/frontend/vue && pnpm exec eventra sync`.

## Runtime path (SDK → mock ingestion)

```text
Component / route → trackFeature() → tracker.track()
                 → Eventra SDK → POST http://localhost:4000/track
```

`pnpm dev:mock` prints a `TRACK HIT` line for every received batch; `pnpm verify` asserts at least one hit per example.

## Re-record

All 40 GIFs (38 example GIFs, `assets/demo.gif`, `assets/overview.gif`) are rendered from real runs by `tools/record-gifs/record.sh` (needs Python with Pillow and free ports 3000 and 4000; about 15 minutes, mostly the server examples and `pnpm verify`).

## Live version (60 s)

1. `pnpm install && pnpm dev:vue` — app + mock server up.
2. In another terminal: `cd examples/frontend/vue && eventra watch`.
3. Add `<TrackedButton event="demo_new" />` to `App.vue` — `eventra.json` updates on save.
4. Click the button — `TRACK HIT` appears in the mock-server terminal.
5. `eventra check` exits 0: `No drift, but the scan was not clean: 1 dynamic event name` (the attribute listener, see above).
