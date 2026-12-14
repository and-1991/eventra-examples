# Eventra + SvelteKit

![demo](./demo.gif)
<sub>Real session on eventra-cli 2.8.0 / eventra-sdk 2.3.1: `sync`, `check`, detected events, and an SDK call reaching the mock server.</sub>

Tested on eventra-cli 2.8.0 / eventra-sdk 2.3.1. The [developers page](https://eventra.dev/developers) listed this stack as "In the docs"; this example runs it.

SvelteKit 2 with Svelte 5 runes and `cli-plugin-svelte`. Server: `hooks.server.ts` (`handle`), `+page.server.ts` (`load` and a form action), each with `withRequest(event.request, userId)`. Browser: `onMount`, an `onclick` handler, `event="..."` in the template and an `event` prop passed to a component.

## Run

```bash
pnpm dev:sveltekit           # :3000
```

The mock ingestion server listens on http://localhost:4000 (`pnpm dev:mock` from the repository root, or started by the `dev:` scripts).

## Events

| Event | Where it comes from |
|---|---|
| `sveltekit_action_export` | form action `export`, server |
| `sveltekit_attr_click` | `<button event="...">` |
| `sveltekit_component_prop_click` | `<TrackedButton event="...">`, read through the component's `{event}` |
| `sveltekit_dynamic_attr_click` | `event={SVELTEKIT_DYNAMIC_ATTR}` |
| `sveltekit_load_view` | `load`, server |
| `sveltekit_page_view` | `onMount`, browser |
| `sveltekit_rune_click` | `onclick` with a `$state` counter |
| `sveltekit_server_request` | `handle` hook, every request |

## Notes

As the CLI docs say, run `svelte-kit sync` before `eventra sync` on a fresh checkout: without `.svelte-kit/tsconfig.json` the `$lib` imports cannot be followed. Here the package's `prepare` script runs it on install, and `tools/verify-all.sh` runs it when the file is missing.

## Eventra CLI

```bash
cd examples/frontend/sveltekit
export EVENTRA_API_KEY=test   # mock key
eventra sync                  # discover events and write them to eventra.json
eventra check                 # exit code 1 on drift (CI gate)
```

On a fresh clone: `pnpm exec svelte-kit sync` first.

## Docs

https://eventra.dev/docs
