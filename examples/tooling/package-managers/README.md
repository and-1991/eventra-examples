# Eventra with npm, yarn, pnpm and bun

Tested on eventra-cli 2.8.0 / eventra-sdk 2.3.1. The [developers page](https://eventra.dev/developers) listed "npm, pnpm, yarn" as "In the docs"; this example installs the same project with each.

`template/` is a plain JavaScript project (no TypeScript, no build step): the SDK as a dependency, the CLI as a dev dependency, one event in `src/index.js` and a committed `eventra.json`.

## Run

```bash
pnpm dev:mock                                   # mock ingestion server :4000, in another terminal
cd examples/tooling/package-managers && pnpm test
```

`test.sh` copies `template/` into a fresh temporary folder for each package manager on `PATH`, installs, runs `eventra check` and the SDK script:

| Package manager | Install | CLI |
|---|---|---|
| npm | `npm install` | `npx eventra check` |
| yarn | `yarn install` | `yarn eventra check` |
| pnpm | `pnpm install` (`--ignore-workspace` here) | `pnpm exec eventra check` |
| bun | `bun install` | `bunx eventra check` |

Last run (needs the network):

```
OK   npm (11.0.0): install, eventra check, SDK -> Eventra flushed: 1 delivered, 0 pending
OK   yarn (1.22.22): install, eventra check, SDK -> Eventra flushed: 1 delivered, 0 pending
OK   pnpm (10.22.0): install, eventra check, SDK -> Eventra flushed: 1 delivered, 0 pending
OK   bun (1.3.1): install, eventra check, SDK -> Eventra flushed: 1 delivered, 0 pending
```

Yarn Berry (2+) was not tested; only Yarn 1 was on this machine.

## Docs

https://eventra.dev/docs
