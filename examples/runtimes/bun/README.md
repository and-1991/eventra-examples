# Eventra + Bun

![demo](./demo.gif)
<sub>Real session on eventra-cli 2.8.0 / eventra-sdk 2.3.1: `sync`, `check`, detected events, and an SDK call reaching the mock server.</sub>

Tested on eventra-cli 2.8.0 / eventra-sdk 2.3.1. The [developers page](https://eventra.dev/developers) listed this stack as "Not tested yet"; this example runs it.

`Bun.serve()` with its `routes` table, and a one-off Bun script. `withRequest(req, userId)` reads the `eventra_aid` cookie from Bun's Fetch `Request`.

## Run

```bash
pnpm dev:bun                 # bun run src/server.ts, :3000 (PORT=... to change)
cd examples/runtimes/bun && bun run src/script.ts
```

The mock ingestion server listens on http://localhost:4000 (`pnpm dev:mock` from the repository root, or started by the `dev:` scripts).

## Events

| Event | Where it comes from |
|---|---|
| `bun_export_clicked` | `POST /export` route |
| `bun_not_found` | the `fetch` fallback (no route matched) |
| `bun_request` | `GET /`, `withRequest(req, ...)` |
| `bun_script_ran` | `src/script.ts`, then `await tracker.flush()` |

## Notes

Checked on Bun 1.3.1: the server, the script, `flush()` returning `{ delivered, pending }`, and the anonymous id taken from a `Cookie: eventra_aid=...` header. The SDK reports `"runtime": "node"` in the batch it sends from Bun (Bun passes as Node); the example adds `runtime: bun <version>` through `defaultProperties`.

## Eventra CLI

```bash
cd examples/runtimes/bun
export EVENTRA_API_KEY=test   # mock key
eventra sync                  # discover events and write them to eventra.json
eventra check                 # exit code 1 on drift (CI gate)
```

## Docs

https://eventra.dev/docs
