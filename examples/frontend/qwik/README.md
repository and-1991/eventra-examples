# Eventra + Qwik

![demo](./demo.gif)
<sub>Real session on eventra-cli 2.8.0 / eventra-sdk 2.3.1: `sync`, `check`, detected events, and an SDK call reaching the mock server.</sub>

Tested on eventra-cli 2.8.0 / eventra-sdk 2.3.1. The [developers page](https://eventra.dev/developers) listed this stack as "Not tested yet"; this example runs it.

Qwik City 1. Server side: `routeLoader$`, `routeAction$` and a `server$` RPC, each with `withRequest(request, userId)`. Browser side: `useVisibleTask$` and `onClick$`. The CLI reads names inside `$()` closures like any other function.

## Run

```bash
pnpm dev:qwik                # vite --mode ssr, :3000
```

The mock ingestion server listens on http://localhost:4000 (`pnpm dev:mock` from the repository root, or started by the `dev:` scripts).

## Events

| Event | Where it comes from |
|---|---|
| `qwik_action_export` | `routeAction$`, server |
| `qwik_attr_click` | `event=` attribute |
| `qwik_dynamic_attr_click` | `event={QWIK_DYNAMIC_ATTR}` |
| `qwik_loader_view` | `routeLoader$`, server |
| `qwik_page_view` | `useVisibleTask$`, browser |
| `qwik_server_rpc` | `server$` called from a button |
| `qwik_signal_click` | `onClick$` with a signal |

## Notes

`@builder.io/qwik-city` depends on `undici: "*"`; undici 8 needs Node 22.19 or later and breaks the Vite config load on earlier Node 22. `pnpm-workspace.yaml` overrides it to `^7.0.0` for qwik-city only. Qwik's Vite plugin does not resolve `~/*` from `tsconfig.json`, so imports are relative.

## Eventra CLI

```bash
cd examples/frontend/qwik
export EVENTRA_API_KEY=test   # mock key
eventra sync                  # discover events and write them to eventra.json
eventra check                 # exit code 1 on drift (CI gate)
```

## Docs

https://eventra.dev/docs
