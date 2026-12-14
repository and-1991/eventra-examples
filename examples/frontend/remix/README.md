# Eventra + Remix

![demo](./demo.gif)
<sub>Real session on eventra-cli 2.8.0 / eventra-sdk 2.3.1: `sync`, `check`, detected events, and an SDK call reaching the mock server.</sub>

Tested on eventra-cli 2.8.0 / eventra-sdk 2.3.1. The [developers page](https://eventra.dev/developers) listed this stack as "Not tested yet"; this example runs it.

Remix 2 on Vite. Two trackers kept apart by Remix's module conventions: `app/lib/tracker.server.ts` (never in the browser bundle) and `app/lib/tracker.client.ts` (never on the server). The loader and the action send from the server with `withRequest(request, userId)`, which reads the browser's `eventra_aid` cookie, so both sides count one visitor.

## Run

```bash
pnpm dev:remix               # :3000
```

The mock ingestion server listens on http://localhost:4000 (`pnpm dev:mock` from the repository root, or started by the `dev:` scripts).

## Events

| Event | Where it comes from |
|---|---|
| `remix_action_export` | `action` (form POST), server |
| `remix_attr_click` | `event=` on the submit button |
| `remix_client_click` | button `onClick`, browser |
| `remix_dynamic_attr_click` | `event={REMIX_DYNAMIC_ATTR}` |
| `remix_loader_view` | `loader`, server, every page load |
| `remix_page_view` | `useEffect`, browser |

## Notes

Remix's Vite plugin does not resolve the `~/*` alias from `tsconfig.json` without `vite-tsconfig-paths`, so the route imports with relative paths. Checked in Chromium: every event above reached the mock server, the server ones with the browser's anonymous id.

## Eventra CLI

```bash
cd examples/frontend/remix
export EVENTRA_API_KEY=test   # mock key
eventra sync                  # discover events and write them to eventra.json
eventra check                 # exit code 1 on drift (CI gate)
```

## Docs

https://eventra.dev/docs
