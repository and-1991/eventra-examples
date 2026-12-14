# Eventra + Electron

![demo](./demo.gif)
<sub>Real session on eventra-cli 2.8.0 / eventra-sdk 2.3.1: `sync`, `check`, detected events, and an SDK call reaching the mock server.</sub>

Tested on eventra-cli 2.8.0 / eventra-sdk 2.3.1. The [developers page](https://eventra.dev/developers) listed this stack as "Not tested yet"; this example runs it.

Two trackers, one per process:

- main process (`src/main.ts`, Node): app lifecycle events, an IPC handler the window calls, and a flush in `before-quit`;
- renderer (`src/renderer.ts`, a Chromium window): the SDK in browser mode (localStorage queue, anonymous id).

`contextIsolation` stays on; the preload script exposes one named function (`window.desktop.exportReport`) instead of the tracker, so the event name is written in the main process where the CLI reads it. `build.mjs` bundles the three entry points with esbuild.

## Run

```bash
pnpm dev:electron            # build + open the window
cd examples/runtimes/electron && pnpm smoke   # hidden window, clicks both buttons, quits after 7 s
```

The mock ingestion server listens on http://localhost:4000 (`pnpm dev:mock` from the repository root, or started by the `dev:` scripts).

## Events

| Event | Where it comes from |
|---|---|
| `electron_app_quit` | main, `before-quit`, then `await mainTracker.flush()` |
| `electron_app_ready` | main, `app.whenReady()` |
| `electron_main_export` | main, `ipcMain.handle("export-report")` |
| `electron_renderer_click` | renderer, a button |
| `electron_window_opened` | renderer, on load |

## Notes

The Electron binary is downloaded by its postinstall script (`electron` is in `allowBuilds` of `pnpm-workspace.yaml`). If it is missing, run `node node_modules/electron/install.js` in this folder. The window's Content-Security-Policy allows `connect-src` to the mock and to `api.eventra.dev`. `pnpm verify` runs the smoke only when `DISPLAY` is set.

## Eventra CLI

```bash
cd examples/runtimes/electron
export EVENTRA_API_KEY=test   # mock key
eventra sync                  # discover events and write them to eventra.json
eventra check                 # exit code 1 on drift (CI gate)
```

## Docs

https://eventra.dev/docs
