# Eventra + AdonisJS

![demo](./demo.gif)
<sub>Real session on eventra-cli 2.8.0 / eventra-sdk 2.3.1: `sync`, `check`, detected events, and an SDK call reaching the mock server.</sub>

Tested on eventra-cli 2.8.0 / eventra-sdk 2.3.1. The [developers page](https://eventra.dev/developers) listed this stack as "Not tested yet"; this example runs it.

AdonisJS 6, written by hand at the size of the official slim starter (no database, no `node ace` scaffolding needed). Eventra is wired the AdonisJS way:

- `providers/eventra_provider.ts`: binds the tracker in the IoC container (`await app.container.make("eventra")`) and flushes it in `shutdown()`, which AdonisJS runs on SIGTERM/SIGINT.
- `app/middleware/eventra_middleware.ts`: router middleware, one event per request; `withRequest(ctx.request.request, userId)` reads the `eventra_aid` cookie from Node's `IncomingMessage`.
- `app/controllers/reports_controller.ts`: a lazily imported controller (`#controllers/*` subpath import).
- `start/events.ts`: a listener of the AdonisJS emitter sends its own event.

## Run

```bash
pnpm dev:adonisjs            # :3000 (PORT=... to change)
curl localhost:3000/
curl -X POST localhost:3000/export
```

The mock ingestion server listens on http://localhost:4000 (`pnpm dev:mock` from the repository root, or started by the `dev:` scripts).

## Events

| Event | Where it comes from |
|---|---|
| `adonis_export_clicked` | `ReportsController.export` |
| `adonis_home` | `GET /` route closure |
| `adonis_report_exported_event` | `emitter.on("report:exported")` in `start/events.ts` |
| `adonis_request` | `EventraMiddleware` |

## Notes

The CLI follows the `#services/*`, `#controllers/*` and `#start/*` subpath imports of `package.json`, so the tracker imported as `#services/tracker` is recognised as the SDK's. `tsc --noEmit` passes with `@adonisjs/tsconfig`.

## Eventra CLI

```bash
cd examples/backend/adonisjs
export EVENTRA_API_KEY=test   # mock key
eventra sync                  # discover events and write them to eventra.json
eventra check                 # exit code 1 on drift (CI gate)
```

## Docs

https://eventra.dev/docs
