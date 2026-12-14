# Eventra + Preact

![demo](./demo.gif)
<sub>Real session on eventra-cli 2.8.0 / eventra-sdk 2.3.1: `sync`, `check`, detected events, and an SDK call reaching the mock server.</sub>

Tested on eventra-cli 2.8.0 / eventra-sdk 2.3.1. The [developers page](https://eventra.dev/developers) listed this stack as "Not tested yet"; this example runs it.

Preact 10 + Vite + `@preact/signals`. A custom hook sends on mount, a signal-driven counter sends on click, and `event="..."` attributes are read by the CLI the same way as in React JSX (`class`, not `className`).

## Run

```bash
pnpm dev:preact              # :3000
```

The mock ingestion server listens on http://localhost:4000 (`pnpm dev:mock` from the repository root, or started by the `dev:` scripts).

## Events

| Event | Where it comes from |
|---|---|
| `preact_attr_click` | `<button event="preact_attr_click">` |
| `preact_counter_mounted` | `useTrackOnMount(...)` in `Counter` |
| `preact_dynamic_attr_click` | `<button event={PREACT_DYNAMIC_ATTR}>` |
| `preact_page_view` | `useTrackOnMount(...)` in `App` |
| `preact_signal_increment` | counter click |

## Notes

`event="..."` is only read by the CLI; `installEventAttributeListener()` in `src/hooks.ts` is what sends it at run time. Its `track(name)` reads the name from the DOM, so the CLI would call it dynamic; the attribute names are listed in `dynamicEvents` of `eventra.json`, which makes `eventra check --strict` pass. The same listener is used in the Remix, SolidStart, Qwik, SvelteKit and Gatsby examples.

## Eventra CLI

```bash
cd examples/frontend/preact
export EVENTRA_API_KEY=test   # mock key
eventra sync                  # discover events and write them to eventra.json
eventra check                 # exit code 1 on drift (CI gate)
```

## Docs

https://eventra.dev/docs
