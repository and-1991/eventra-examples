# Eventra + monorepos

![demo](./demo.gif)
<sub>Real session on eventra-cli 2.8.0 / eventra-sdk 2.3.1: `sync`, `check`, detected events, and an SDK call reaching the mock server.</sub>

Tested on eventra-cli 2.8.0 / eventra-sdk 2.3.1. The [developers page](https://eventra.dev/developers) listed this stack as "In the docs"; this example runs it.

A workspace (`"workspaces": ["apps/*", "packages/*"]`) with one `eventra.json` at its root:

```
monorepo/
├── eventra.json
├── packages/analytics/        @acme/analytics: the tracker, a trackFeature wrapper, event-name constants
├── apps/api/                  imports @acme/analytics and @acme/analytics/events
└── apps/web/                  its own "@/*" alias in apps/web/tsconfig.json, plus posthog-js
```

## Run

```bash
cd examples/tooling/monorepo
pnpm dev:api                 # tsx apps/api/src/index.ts
eventra sync && eventra check
```

The mock ingestion server listens on http://localhost:4000 (`pnpm dev:mock` from the repository root, or started by the `dev:` scripts).

## Events

| Event | Where it comes from |
|---|---|
| `monorepo_api_inline` | `apps/api`, a name written at the call |
| `monorepo_api_started` | `apps/api`, constant from `@acme/analytics/events` |
| `monorepo_checkout_completed` | both apps, the same constant |
| `monorepo_web_checkout_button` | `apps/web/src/lib/checkout.ts`, imported as `@/lib/checkout` |
| `monorepo_web_posthog_purchase` | `posthog.capture(...)` in `apps/web`, `posthog` preset |

## Notes

What this shows, each checked:

- `sync` at the root follows `@acme/analytics` and `@acme/analytics/events` by the workspace folder.
- `check` passes on a copy of the folder **without** `node_modules`: the CLI finds workspace packages without an install.
- `apps/web` resolves `@/lib/checkout` with its own nearest `tsconfig.json`; the root one has no `paths`.
- `eventra init --yes` at the root writes the `posthog` sink although only `apps/web/package.json` has `posthog-js`: `init` looks through every workspace member.

The apps and the package are also members of this repository's pnpm workspace (`pnpm-workspace.yaml`), so `@acme/analytics` is linked for running `apps/api`.

## Eventra CLI

```bash
cd examples/tooling/monorepo
export EVENTRA_API_KEY=test   # mock key
eventra sync                  # discover events and write them to eventra.json
eventra check                 # exit code 1 on drift (CI gate)
```

From the monorepo root; one `eventra.json` covers every app and package.

## Docs

https://eventra.dev/docs
