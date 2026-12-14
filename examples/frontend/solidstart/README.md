# Eventra + SolidStart

![demo](./demo.gif)
<sub>Real session on eventra-cli 2.8.0 / eventra-sdk 2.3.1: `sync`, `check`, detected events, and an SDK call reaching the mock server.</sub>

Tested on eventra-cli 2.8.0 / eventra-sdk 2.3.1. The [developers page](https://eventra.dev/developers) listed this stack as "Not tested yet"; this example runs it.

SolidStart 1 (Vinxi). One tracker module serves both sides. `onMount` sends in the browser; `exportReport` is a server function (`"use server"` inside `action()`), where `getRequestEvent().request` gives the Fetch `Request` for `withRequest()`.

## Run

```bash
pnpm dev:solidstart          # :3000
```

The mock ingestion server listens on http://localhost:4000 (`pnpm dev:mock` from the repository root, or started by the `dev:` scripts).

## Events

| Event | Where it comes from |
|---|---|
| `solidstart_attr_click` | `event=` attribute |
| `solidstart_dynamic_attr_click` | `event={SOLID_DYNAMIC_ATTR}` |
| `solidstart_page_view` | `onMount`, browser |
| `solidstart_server_export` | server function `exportReport` |
| `solidstart_signal_click` | signal counter click |

## Notes

`@solidjs/start` 1.5.1 installs `seroval` 1.7 next to `seroval-plugins` 1.9, which needs `seroval` 1.8 or later; the dev server then fails with `Missing "./shared" specifier in "seroval"`. `pnpm-workspace.yaml` overrides `@solidjs/start>seroval` to `^1.9.0`. Not an Eventra issue.

## Eventra CLI

```bash
cd examples/frontend/solidstart
export EVENTRA_API_KEY=test   # mock key
eventra sync                  # discover events and write them to eventra.json
eventra check                 # exit code 1 on drift (CI gate)
```

## Docs

https://eventra.dev/docs
