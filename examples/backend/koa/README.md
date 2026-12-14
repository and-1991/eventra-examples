# Eventra + Koa

![demo](./demo.gif)
<sub>Real session on eventra-cli 2.8.0 / eventra-sdk 2.3.1: `sync`, `check`, detected events, and an SDK call reaching the mock server.</sub>

Tested on eventra-cli 2.8.0 / eventra-sdk 2.3.1. The [developers page](https://eventra.dev/developers) listed this stack as "Not tested yet"; this example runs it.

Koa 3 + `@koa/router`. One middleware sends an event per request after the handlers ran, a route uses `withUser()`, and `app.on("error")` sends one for errors thrown with `ctx.throw()`. The process flushes on SIGINT/SIGTERM.

## Run

```bash
pnpm dev:koa                 # :3000
curl localhost:3000/
curl -X POST localhost:3000/export
curl localhost:3000/fail     # 500, sends koa_error
```

The mock ingestion server listens on http://localhost:4000 (`pnpm dev:mock` from the repository root, or started by the `dev:` scripts).

## Events

| Event | Where it comes from |
|---|---|
| `koa_error` | `app.on("error")` (`src/app.ts`) |
| `koa_export_clicked` | `POST /export`, `tracker.withUser(id).track(...)` |
| `koa_home` | `GET /` through the `trackFeature` wrapper |
| `koa_request` | the middleware, after `await next()` |

## Notes

Koa 2 (`koa@2.x`) does not start under `tsx` here: its dependency `is-generator-function@1.1.2` throws `getGeneratorFunction is not a function` on load. That is a Koa 2 / loader problem, not an Eventra one; Koa 3 has no such dependency.

## Eventra CLI

```bash
cd examples/backend/koa
export EVENTRA_API_KEY=test   # mock key
eventra sync                  # discover events and write them to eventra.json
eventra check                 # exit code 1 on drift (CI gate)
```

## Docs

https://eventra.dev/docs
