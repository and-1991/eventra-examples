# Eventra + Deno

![demo](./demo.gif)
<sub>Real session on eventra-cli 2.8.0 / eventra-sdk 2.3.1: `sync`, `check`, detected events, and an SDK call reaching the mock server.</sub>

Tested on eventra-cli 2.8.0 / eventra-sdk 2.3.1. The [developers page](https://eventra.dev/developers) listed this stack as "Not tested yet"; this example runs it.

`Deno.serve()` and a one-off Deno script. Deno resolves `@eventra_dev/eventra-sdk` from `node_modules` (`"nodeModulesDir": "manual"` in `deno.json`); the `deno` binary comes from the `deno` npm package, so nothing has to be installed globally.

## Run

```bash
pnpm dev:deno                # deno run --allow-net --allow-env --allow-read src/server.ts
cd examples/runtimes/deno && pnpm test   # src/script.ts
```

The mock ingestion server listens on http://localhost:4000 (`pnpm dev:mock` from the repository root, or started by the `dev:` scripts).

## Events

| Event | Where it comes from |
|---|---|
| `deno_export_clicked` | `POST /export`, `withRequest(req, ...)` |
| `deno_request` | every other request, `withRequest(req, ...)` |
| `deno_script_ran` | `src/script.ts`, then `await tracker.flush()` |

## Notes

Checked on Deno 2.x: the constructor does not throw (Deno is not taken for a browser), events arrive, `withRequest()` reads `eventra_aid` from the Fetch `Request`. As on Bun, the SDK labels the batch `"runtime": "node"`; the example sends `runtime: deno <version>` as a default property. Imports use the `.ts` extension, as Deno requires; `tsconfig.json` sets `allowImportingTsExtensions` so the CLI and `tsc` accept them.

## Eventra CLI

```bash
cd examples/runtimes/deno
export EVENTRA_API_KEY=test   # mock key
eventra sync                  # discover events and write them to eventra.json
eventra check                 # exit code 1 on drift (CI gate)
```

## Docs

https://eventra.dev/docs
