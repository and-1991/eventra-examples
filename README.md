# Eventra Examples

Working examples and a test bench for the **Eventra SDK**, **CLI** and **framework plugins**: frontend, backend, edge runtimes and third-party analytics.

![pnpm verify across all examples](./assets/overview.gif)

*`pnpm verify` across all examples, a real run. Every example also has its own `demo.gif`.*

[Packages](#packages) | [Quick start](#quick-start) | [Compatibility matrix](#compatibility-matrix) | [Demo](./docs/DEMO.md) | [Test results](./docs/TEST-RESULTS.md) | [Limitations](./docs/CLI-LIMITATIONS.md) | [Changelog](./CHANGELOG.md) | [Eventra docs](https://eventra.dev/docs)

---

## Packages

| Package | Version | Role |
|---|---|---|
| [`@eventra_dev/eventra-sdk`](https://www.npmjs.com/package/@eventra_dev/eventra-sdk) | **2.3.1** | Send events from browser, Node.js and edge runtimes — batching, retry, circuit breaker, idempotency |
| [`@eventra_dev/eventra-cli`](https://www.npmjs.com/package/@eventra_dev/eventra-cli) | **2.8.0** | Statically discover event names (`sync` / `check` / `watch` / `send`), cross-file wrappers, third-party `sinks` |
| [`@eventra_dev/cli-plugin-vue`](https://www.npmjs.com/package/@eventra_dev/cli-plugin-vue) | **1.3.8** | `.vue` SFCs (Vue, Nuxt) |
| [`@eventra_dev/cli-plugin-svelte`](https://www.npmjs.com/package/@eventra_dev/cli-plugin-svelte) | **1.3.6** | declarative `event="..."` in `.svelte` |
| [`@eventra_dev/cli-plugin-astro`](https://www.npmjs.com/package/@eventra_dev/cli-plugin-astro) | **1.3.6** | `.astro` frontmatter |
| [`@eventra_dev/cli-plugin-angular`](https://www.npmjs.com/package/@eventra_dev/cli-plugin-angular) | **1.3.10** | Angular templates (`[attr.event]`) |

## Quick start

```bash
pnpm install
export EVENTRA_API_KEY=test      # mock key; eventra.json has no apiKey (cli 2.7.8+)
pnpm dev:react                   # app :3000 + mock ingestion API :4000
```

```bash
cd examples/frontend/vue
pnpm exec eventra sync           # discover events -> eventra.json
pnpm exec eventra check          # exit 1 on drift (CI gate)
pnpm exec eventra watch          # live updates on save
```

Real output and a step-by-step Vue session: [docs/DEMO.md](./docs/DEMO.md).

![eventra sync/check on the Vue example](./assets/demo.gif)

## Compatibility matrix

| | CLI detection | Plugin needed | SDK runtime |
|---|---|---|---|
| [React](./examples/frontend/react) | native (incl. JSX `event=`) | — | yes |
| [Vue](./examples/frontend/vue) | yes | `cli-plugin-vue` | yes |
| [Nuxt](./examples/frontend/nuxt) | yes | `cli-plugin-vue` | yes |
| [Svelte](./examples/frontend/svelte) | JS calls native, `event=` via plugin | `cli-plugin-svelte` | yes |
| [Astro](./examples/frontend/astro) | yes | `cli-plugin-astro` | yes |
| [Angular](./examples/frontend/angular) | yes | `cli-plugin-angular` | yes |
| [Next.js](./examples/frontend/next) · [Vanilla](./examples/frontend/vanilla) | native | — | yes |
| [Node](./examples/backend/node) · [Express](./examples/backend/express) · [Fastify](./examples/backend/fastify) · [Hono](./examples/backend/hono) · [NestJS](./examples/backend/nestjs) | native | — | yes |
| [Anonymous visitors to user](./examples/identity/anonymous-merge) (SDK 2.2.0: `withRequest()`, `eventra_aid` cookie) | native (`withRequest()` chains since cli 2.7.5) | — | yes |
| [Cloudflare Workers](./examples/runtimes/cloudflare) · [Vercel](./examples/runtimes/vercel) | native | — | yes |
| [Preact](./examples/frontend/preact) · [Remix](./examples/frontend/remix) · [SolidStart](./examples/frontend/solidstart) · [Qwik](./examples/frontend/qwik) · [Gatsby](./examples/frontend/gatsby) | native (incl. JSX `event=`) | — | yes, browser and server |
| [SvelteKit](./examples/frontend/sveltekit) (run `svelte-kit sync` first) | yes | `cli-plugin-svelte` | yes, browser and server |
| [Koa](./examples/backend/koa) · [AdonisJS](./examples/backend/adonisjs) | native | — | yes |
| [AWS Lambda](./examples/runtimes/aws-lambda) · [Netlify Functions](./examples/runtimes/netlify) | native | — | yes, `await flush()` per invocation |
| [Bun](./examples/runtimes/bun) · [Deno](./examples/runtimes/deno) | native | — | yes |
| [Electron](./examples/runtimes/electron) | native | — | yes, main process and window |
| [React Native (Expo)](./examples/mobile/react-native) | native, plus PostHog / Segment / Amplitude RN via `sinks` | — | yes, `identify()` in memory |
| [Monorepo](./examples/tooling/monorepo) · [CI pipelines](./examples/tooling/ci) (GitHub Actions, GitLab, Bitbucket, CircleCI, Buildkite) · [npm / yarn / pnpm / bun](./examples/tooling/package-managers) | native | — | yes |
| [PostHog](./examples/analytics/posthog) · [Segment](./examples/analytics/segment) · [Amplitude](./examples/analytics/amplitude) · [GA4](./examples/analytics/ga4) · [GA4 by script tag](./examples/analytics/ga4-script-tag) (no package, `init` finds gtag.js, cli 2.7.11) · [OpenPanel](./examples/analytics/openpanel) (`openpanel` preset, `data-track`, cli 2.7.12) | via `sinks` | — | uses your analytics SDK |

Dev scripts: `pnpm dev:<anonymous|react|vue|nuxt|astro|svelte|vanilla|angular|next|node|express|fastify|hono|nest|vercel|posthog|segment|amplitude|ga4|ga4-script|openpanel|preact|remix|solidstart|qwik|sveltekit|gatsby|koa|adonisjs|bun|deno|electron|react-native>`, `pnpm test:<cf|lambda|netlify|ci-branches|package-managers>`.

Every stack that [eventra.dev/developers](https://eventra.dev/developers) lists as "Not tested yet" or "In the docs" now has a runnable example here (the rows from Preact down). Each has its own `demo.gif` except `package-managers`, whose test installs from the network.

Every example also shows the tracker forms the CLI reads since 2.7.10 / 2.7.11: a tracking function behind a type cast (`useCapture() as Capture`), one handed to another function that writes the name (`reportMetric(capture)`, `download({ capture })`), and a member of a hook result with a declared type (`const analytics = useAnalytics(); analytics.trackEvent("x")`). The framework examples add a prop or input of any name, Vue `lang="tsx"`, Astro `define:vars` and an aliased Angular `Component`; Next.js and Vercel send with `withRequest(await cookies())`. Each example's README lists its events.

Since cli 2.7.12 / sdk 2.3.0 every example also has: a wrapper that takes the name from an array pattern (`sendFirst(["x"])`) and from `args[0]` of a rest parameter, a constant in a `namespace` and one read through `import * as`, and a tracker handed on through a variable typed `any`. Every tracker uses `enabled` (on unless `EVENTRA_ENABLED=false` or the framework's `VITE_`/`NEXT_PUBLIC_`/`PUBLIC_` variant), `defaultProperties: { example }` and one `setDefaultProperties()`, a typed tracker (`tracker as Eventra<PatternEvent>`), and examples that flush log `{ delivered, pending }`. The frontend examples read a `data-analytics` attribute through a `sinks` `{ "attribute": ... }` rule, Nuxt uses components with no `import`, and Angular an interpolated `attr.event="{{ x }}"` (fixed in plugin 1.3.9).

## Tests

```bash
pnpm test:cli     # CLI scenarios (detection, send, watch, check…)
pnpm test:sdk     # SDK scenarios (batching, retry, circuit breaker…)
pnpm verify:cli   # sync + check + expected events across all 41 examples/fixtures (also in CI)
pnpm verify       # same + live SDK smoke against the mock server (local only: needs next/nest/workerd)
```

Plus headless-Chromium browser scenarios (`tools/sdk-feature-tests/browser-run.mjs`). Latest results and plugin coverage: [docs/TEST-RESULTS.md](./docs/TEST-RESULTS.md). CI runs `test:cli`, `test:sdk` and `verify:cli`; the full `verify` and the browser suite stay local.

## Repository layout

```
examples/{frontend,backend,runtimes,analytics,identity,mobile,tooling}/   runnable apps, each with its own eventra.json
tools/cli-feature-tests · sdk-feature-tests       standalone diagnostic suites
tools/analytics-fixture-*                         adversarial call shapes for sinks
tools/mock-server                                 local ingestion + CLI endpoint (:4000)
docs/                                             demo, test results, research notes
```

## Further reading

- [docs/FINDINGS.md](./docs/FINDINGS.md) — per-plugin mechanics, anti-patterns, bugs found/fixed upstream, stress tests
- [docs/CLI-LIMITATIONS.md](./docs/CLI-LIMITATIONS.md) — what the CLI and plugins do not cover (with evidence level)
- [CHANGELOG.md](./CHANGELOG.md) · [docs/VERSIONS.md](./docs/VERSIONS.md) — release notes, per-version package pins, `pnpm use-version vX.Y.Z`
- [docs/TEST-RESULTS.md](./docs/TEST-RESULTS.md) — versions, matrix, open limitations
- [Eventra docs](https://eventra.dev/docs)

## License

MIT © 2026 Yuriy Korolik — see [LICENSE](./LICENSE).
