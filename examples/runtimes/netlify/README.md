# Eventra + Netlify Functions

![demo](./demo.gif)
<sub>Real session on eventra-cli 2.8.0 / eventra-sdk 2.3.1: `sync`, `check`, detected events, and an SDK call reaching the mock server.</sub>

Tested on eventra-cli 2.8.0 / eventra-sdk 2.3.1. The [developers page](https://eventra.dev/developers) listed this stack as "In the docs"; this example runs it.

Netlify Functions 2.0 (web `Request` in, `Response` out) and a Scheduled Function. `netlify.toml` points at `netlify/functions`.

## Run

```bash
cd examples/runtimes/netlify
pnpm test                    # calls both functions locally (scripts/invoke-local.ts)
npx netlify dev              # with the Netlify CLI: http://localhost:8888/api/track
```

The mock ingestion server listens on http://localhost:4000 (`pnpm dev:mock` from the repository root, or started by the `dev:` scripts).

## Events

| Event | Where it comes from |
|---|---|
| `netlify_export_clicked` | `track.ts`, on POST |
| `netlify_function_hit` | `track.ts` (`config.path = "/api/track"`), user from the `uid` cookie |
| `netlify_scheduled_run` | `nightly.ts` (`schedule: "@daily"`) |

## Notes

Netlify is not detected as serverless by the SDK, so it batches on a timer like any Node process. Both functions `await tracker.flush()` before they finish; without it the batch can be lost when Netlify freezes the function.

## Eventra CLI

```bash
cd examples/runtimes/netlify
export EVENTRA_API_KEY=test   # mock key
eventra sync                  # discover events and write them to eventra.json
eventra check                 # exit code 1 on drift (CI gate)
```

## Docs

https://eventra.dev/docs
