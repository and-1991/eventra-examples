# Eventra + Gatsby

![demo](./demo.gif)
<sub>Real session on eventra-cli 2.8.0 / eventra-sdk 2.3.1: `sync`, `check`, detected events, and an SDK call reaching the mock server.</sub>

Tested on eventra-cli 2.8.0 / eventra-sdk 2.3.1. The [developers page](https://eventra.dev/developers) listed this stack as "Not tested yet"; this example runs it.

Gatsby 5. Page views come from `onRouteUpdate` in `gatsby-browser.tsx` (Gatsby navigates client-side after the first load), a button sends from the page, and a Gatsby Function (`src/api/export.ts`) sends from the server with `withRequest(req, userId)` on its Express-style request. `process.env.GATSBY_*` is inlined into the browser bundle.

## Run

```bash
pnpm dev:gatsby              # gatsby develop, :3000 (slow first start)
```

The mock ingestion server listens on http://localhost:4000 (`pnpm dev:mock` from the repository root, or started by the `dev:` scripts).

## Events

| Event | Where it comes from |
|---|---|
| `gatsby_attr_click` | `event=` attribute |
| `gatsby_dynamic_attr_click` | `event={GATSBY_DYNAMIC_ATTR}` |
| `gatsby_export_clicked` | button on the index page |
| `gatsby_function_export` | Gatsby Function `/api/export`, server |
| `gatsby_route_update` | `onRouteUpdate` in `gatsby-browser.tsx` |

## Notes

`gatsby develop` prints `ERROR UNKNOWN` twice on Node 22: it is the `punycode` deprecation warning, the site works.

## Eventra CLI

```bash
cd examples/frontend/gatsby
export EVENTRA_API_KEY=test   # mock key
eventra sync                  # discover events and write them to eventra.json
eventra check                 # exit code 1 on drift (CI gate)
```

## Docs

https://eventra.dev/docs
