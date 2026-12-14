# Changelog

Versions of **this examples repo** (git tags `vX.Y.Z`), not of the Eventra packages — each entry lists the package versions it pins. Format: [Keep a Changelog](https://keepachangelog.com/); versioning: [SemVer](https://semver.org/) applied to the repo (minor = new/updated packages or examples, major = restructure or breaking change to how examples are run).

Switch between versions: `pnpm use-version v1.2.0` (see [docs/VERSIONS.md](./docs/VERSIONS.md)).

> Tags before `v1.0.0` were added retroactively on 2026-11-04 to historic commits; they were not re-tested at that time. Pinned package ranges are read from the `package.json` files at each commit.

## [Unreleased]

_Nothing yet._

## [1.8.1] — 2026-12-14

Pinned: **cli 2.8.0 · sdk 2.3.1 · vue 1.3.8 · svelte 1.3.6 · astro 1.3.6 · angular 1.3.10** (unchanged)

### Fixed
- GitHub release notes: links to repository files, such as [docs/CLI-LIMITATIONS.md](./docs/CLI-LIMITATIONS.md), were relative and did not open from the release page. `.github/workflows/release.yml` now points them at the files of the tag.
- `CHANGELOG.md`: compare links added for 1.6.0 to 1.8.1.

## [1.8.0] — 2026-12-14

Pinned: **cli 2.8.0 · sdk 2.3.1 · vue 1.3.8 · svelte 1.3.6 · astro 1.3.6 · angular 1.3.10**

### Changed (cli 2.8.0, sdk 2.3.1, angular 1.3.10)
- `@eventra_dev/eventra-cli` 2.7.12 → 2.8.0, `@eventra_dev/eventra-sdk` 2.3.0 → 2.3.1, `cli-plugin-angular` 1.3.9 → 1.3.10, all published 2026-12-11 with no release note; read from the tarball diffs. Section 14 of [docs/CLI-LIMITATIONS.md](./docs/CLI-LIMITATIONS.md) lists each change and its test.
- CLI 2.8.0 takes the SDK's name rule (emoji, `!`, `?` kept; NUL and line breaks removed), so two checks that pinned the old rule were rewritten: `run.mjs` section 8 and `run-2.6.8.mjs` section 6. The CLI now needs Node 20.19 or later.
- New tests: `tools/cli-feature-tests/run-2.8.0.mjs` (23: names, `send` completeness and its reasons, the empty snapshot, `engines`, angular `.html` no component uses) and `tools/sdk-feature-tests/browser-run-2.3.1.mjs` (14: turning `persistQueue`, `anonymousId` or `anonymousIdCookie` off removes what an earlier visit stored).
- `pnpm-workspace.yaml`: `overrides` moved above `minimumReleaseAgeExclude`, because `tools/auto-update.mjs apply` rewrites everything from that key to the end of the file.
- All GIFs re-recorded on the new versions.

### Added
- A runnable example for each of the 21 stacks that [eventra.dev/developers](https://eventra.dev/developers) listed as "Not tested yet" or "In the docs". Each one has its own `eventra.json`, README with its events, an entry in `tools/verify-all.sh` and a `dev:` or `test:` script:
  - frontend: `preact`, `remix` (Remix 2, `.server`/`.client` trackers), `solidstart` (server function), `qwik` (`routeLoader$`, `routeAction$`, `server$`), `sveltekit` (Svelte 5, hooks, load, form action, `cli-plugin-svelte`), `gatsby` (`onRouteUpdate`, Gatsby Function);
  - backend: `koa` (Koa 3), `adonisjs` (AdonisJS 6: provider with `shutdown()` flush, middleware, emitter listener);
  - runtimes: `aws-lambda` (HTTP API + SQS handlers, SAM template), `netlify` (Functions 2.0 + scheduled), `bun`, `deno`, `electron` (main process and window);
  - mobile: `react-native` (Expo 54, `identify()`/`reset()`, PostHog / Segment / Amplitude React Native through `sinks`);
  - tooling: `monorepo` (workspace package, per-app alias, `init` across members), `ci` (GitHub Actions, GitLab CI, Bitbucket Pipelines, CircleCI, Buildkite pipelines and a script that checks the `branch` each one sends), `package-managers` (npm, yarn, pnpm, bun).
- Server-side examples among them send with `withRequest(request, userId)` on the framework's own request object (Fetch `Request`, Node `IncomingMessage`, Gatsby's Express-style request).
- `pnpm-workspace.yaml`: monorepo example members; `deno` and `electron` in `allowBuilds`; overrides `@solidjs/start>seroval` (^1.9.0) and `@builder.io/qwik-city>undici` (^7.0.0), see the SolidStart and Qwik READMEs.

### Verified
- Suites on cli 2.8.0 / sdk 2.3.1: CLI 692 / 692, SDK 230 / 230, browser 105 / 105.
- Every example has a `demo.gif` except `tooling/package-managers` (its test installs from the network); `tools/record-gifs/capture.py` knows the new ones, Koa and AdonisJS run there on `PORT=3300`.
- `pnpm verify` ALL PASSED: 41 CLI checks (16 new), 32 SDK smoke runs (16 new), 0 failures. `tsc --noEmit` passes in every new example.
- In headless Chromium every browser and server event of Preact, Remix, SolidStart, Qwik, SvelteKit and Gatsby reached the mock server. Electron (`pnpm smoke`) sent from both processes. Bun and Deno servers read `eventra_aid` with `withRequest()`. React Native: `expo export --platform android` bundles, `identify()` and `reset()` work under `navigator.product = "ReactNative"`.
- `eventra check` passes in the monorepo with no `node_modules`; `eventra init --yes` at its root finds `posthog-js` from one app. `eventra send` reports the branch from `GITHUB_REF_NAME`, `CI_COMMIT_REF_NAME`, `BITBUCKET_BRANCH`, `CIRCLE_BRANCH` and `BUILDKITE_BRANCH`.
- Observed: from Bun and Deno the SDK labels the batch `"runtime": "node"`; the `posthog` preset also finds `usePostHog()` from `posthog-react-native`, which the CLI README does not list.
- Not covered: running the pipeline files on the CI services, a real device or emulator for React Native, Yarn 2+, a deploy to AWS or Netlify.

### Removed
- `vercel` in the repository root: a stray copy of an old `tools/verify-all.sh`, committed by accident in 1.7.0 and used by nothing.

### Fixed
- `pnpm dev` filtered on a package name that does not exist (`express`); it now runs the Express example as `pnpm dev:express` does.
- Root `package.json` version was 1.5.3 since 1.5.3; it is 1.8.0.
- Example READMEs: the "Detected events" line had fallen behind `eventra.json` in seven examples (it is now generated from it), and two linked to a root README section that no longer exists.
- Express error middleware printed an emoji.

## [1.7.0] — 2026-12-10

Pinned: **cli 2.7.12 · sdk 2.3.0 · vue 1.3.8 · svelte 1.3.6 · astro 1.3.6 · angular 1.3.9**

This release was prepared on 2.7.11 / 2.2.5 and, before it was committed, moved to the versions published later the same day. The 2.7.12 / 2.3.0 part comes first; the 2.7.11 part below it still holds.

### Changed (cli 2.7.12, sdk 2.3.0, plugins)
- `@eventra_dev/eventra-cli` 2.7.11 → 2.7.12, `@eventra_dev/eventra-sdk` 2.2.5 → 2.3.0, `cli-plugin-vue` 1.3.7 → 1.3.8, `cli-plugin-svelte` and `cli-plugin-astro` 1.3.5 → 1.3.6, `cli-plugin-angular` 1.3.8 → 1.3.9. Only the CLI had a release note; the SDK and the plugins were read from their tarballs, READMEs and types.
- Every example: a wrapper reading the name from an array pattern and from `args[0]`, a `namespace` constant and an `import * as` constant, a tracker handed on through a variable typed `any`, a typed tracker (`tracker as Eventra<PatternEvent>`), `enabled`, `defaultProperties` and `setDefaultProperties()`, and `{ delivered, pending }` from `flush()` where the example flushes. Frontend examples read a `data-analytics` attribute through a `sinks` attribute rule; Nuxt uses components with no `import` (`PatternsAutoButton`, `Lazy...`, kebab-case); Angular sends from an interpolated `attr.event="{{ x }}"`, and `angular_input_any_name` is back in `verify-all.sh` (FINDINGS #22 fixed in plugin 1.3.9). Next.js keeps its browser tracker on `globalThis`.
- Old pinned gaps that 2.7.12 closed are now ordinary checks: a cast or `!` wrapper reference at its call (`run.mjs`), array patterns (`run-2.7.4.mjs` section 4).
- Fixed in the examples: properties sent as options and so dropped (`hono_request`/`hono_response`, `fastify_response`, the NestJS tracker service, `makeSender` in express/node/fastify, `trackFeature` in vue/nuxt/svelte/astro); `.catch()` on the `void` of `track()` in hono; `@types/node` added to hono, node and fastify, and TypeScript 5.9 in hono (hono 4.12 types need 5.7), so `tsc --noEmit` passes in all three.

### Added (cli 2.7.12, sdk 2.3.0)
- Example `examples/analytics/openpanel` (`pnpm dev:openpanel`): `@openpanel/web`, the `openpanel` preset, `op.track`, `window.op("track")`, `data-track` and a spread written in place; `init --yes` offers the preset from the package and from the `op1.js` tag.
- `tools/cli-feature-tests/run-2.7.12.mjs` (104 checks) and `tools/sdk-feature-tests/run-2.3.0.mjs` (26 checks).
- Findings 23 to 26 in [docs/FINDINGS.md](./docs/FINDINGS.md), section 13 of [docs/CLI-LIMITATIONS.md](./docs/CLI-LIMITATIONS.md); findings 19 to 22 closed.

### Verified (cli 2.7.12, sdk 2.3.0)
- CLI 670 / 670 (110 + 170 + 36 + 47 + 71 + 60 + 72 + 104), SDK 230 / 230 (28 + 27 + 12 + 42 + 73 + 22 + 26), browser 91 / 91, full `pnpm verify` ALL PASSED (25 CLI checks, 15 SDK smoke, 0 failures). All 24 GIFs re-recorded (new one for `analytics/openpanel`).
- Each item of the 2.7.12 note holds. Found: a `const` object through a namespace or `import * as` is not read (#23); two Vue or Svelte components with no `import` and a same-named variable lose the second one's bound event silently (#24, also in the previous versions); a dotted `nameProperty` whose name comes from a parameter one level down is lost silently (#25); a shorthand `{ event }` in a rule call inside a wrapper is also listed as dynamic (#26, also in 2.7.11).

### Changed (cli 2.7.11 part)
- `@eventra_dev/eventra-cli` 2.7.5 → 2.7.11, `@eventra_dev/eventra-sdk` 2.2.1 → 2.2.5, `cli-plugin-vue` 1.3.4 → 1.3.7, `cli-plugin-svelte` and `cli-plugin-astro` 1.3.3 → 1.3.5, `cli-plugin-angular` 1.3.6 → 1.3.8. All were on npm when checked, although the release notes called several of them unpublished.
- Every example shows the tracker forms the CLI reads since 2.7.10 / 2.7.11: a tracking function behind a type cast, one handed to another function that writes the name, and a member of a hook result with a declared type (3 to 5 new events per example, listed in each README and in `verify-all.sh`). Framework extras: a prop of any name (Vue, Nuxt, Svelte, Astro), Vue `<script setup lang="tsx">`, Astro `define:vars`, an Angular component with an aliased `Component` import, a React and Next.js callback prop; Next.js and Vercel send with `withRequest(await cookies())`.
- `eventra.json` files no longer carry an empty `apiKey` (cli 2.7.8 drops it on `sync`).
- `run-2.6.5-core.mjs`: the plugin-message checks follow cli 2.7.x, which loads only the four official plugin names and skips any other `@eventra_dev/cli-plugin-*` name with a warning.
- Svelte example: `vitePreprocess` in `vite.config.ts` (types in `<script lang="ts">`). Vercel example: `track(name, { properties })` (the old call passed properties as options and failed `next build`).

### Added (cli 2.7.11 part)
- Example `examples/analytics/ga4-script-tag` (`pnpm dev:ga4-script`): gtag.js loaded by a `<script>` tag, no analytics package; `eventra init --yes` finds it and enables the `ga4` sink.
- `tools/cli-feature-tests/run-2.7.11.mjs` (72 checks: casts, handed-on trackers, hook result members, `init` script tags, `eventra.json` without key and endpoint, escaped terminal output, Vue `src` limits) and `tools/sdk-feature-tests/run-2.2.5.mjs` (22 checks: shared signal and `beforeExit` listeners, flush of every instance on a signal, one warning per crowd, `cookies()` Promise warning, `maxRetries` limits).
- Findings 19 to 22 in [docs/FINDINGS.md](./docs/FINDINGS.md) and section 12 of [docs/CLI-LIMITATIONS.md](./docs/CLI-LIMITATIONS.md).

### Verified (cli 2.7.11 part; each claim of the release notes was reproduced here, not taken on trust)
- CLI 567 / 567, SDK 204 / 204, browser 91 / 91, full `pnpm verify` ALL PASSED (24 CLI checks, 15 SDK smoke, 0 failures). All 23 GIFs re-recorded (new one for `analytics/ga4-script-tag`).
- Real repositories with the published CLIs side by side: saleor-dashboard 43 → 46, outline 0 → 2 (with `init --yes`), langfuse 349 → 404, formbricks 61 → 65, nothing lost. All as the notes say.
- Found: CLI README contradicts itself on gtag.js by script tag (#19), "handed on up to four times" means five functions (#20), the config sample still shows empty `apiKey`/`endpoint` (#21), and `cli-plugin-angular` 1.3.8 loses every component input of a template that has an interpolated `attr.event="{{ x }}"`, with no message (#22, open).
- Not covered: Svelte `$props()` (the example is Svelte 4), Nuxt components used without `import` (documented as unsupported upstream), the server-side items of the notes (dashboard, ingest-api, rollup, Node 24 images).

## [1.6.1] — 2026-12-02

Pinned: **cli 2.7.5 · sdk 2.2.1 · vue 1.3.4 · svelte 1.3.3 · astro 1.3.3 · angular 1.3.6**

### Changed
- `@eventra_dev/eventra-cli` 2.7.4 → 2.7.5 ([npm](https://www.npmjs.com/package/@eventra_dev/eventra-cli/v/2.7.5)) and `@eventra_dev/eventra-sdk` 2.2.0 → 2.2.1 ([npm](https://www.npmjs.com/package/@eventra_dev/eventra-sdk/v/2.2.1)): both fix gaps found by this repo's tests in 1.6.0.
- The tests that pinned those gaps (`run-2.2.0.mjs` A1b, `run-2.7.4.mjs` sections 4 and 6) are now ordinary checks; 5 new SDK checks and 13 new CLI checks.

### Verified (each claim of the release notes was reproduced here, not taken on trust)
- FINDINGS #16, SDK 2.2.1: a bare Next.js `cookies()` store is read; a Promise (no `await`) gives `undefined`, as documented; `withRequest(store, id)` sends both ids.
- FINDINGS #17, CLI 2.7.5: `withRequest()` is found as a chain, in a variable, with a typed scope, with `?.` and on a tracker typed `any`; an object of your own with that method is not counted; it silences the `check` tip. `examples/identity/anonymous-merge` now syncs 2 events.
- FINDINGS #18, CLI 2.7.5: calls that take their name from an array pattern are no longer silent nor listed as a wrapper: cause `pattern` under "Dynamic event names", `--strict` fails. The names behind such patterns are still not followed into the callers (still open, as upstream says).
- CLI 497 / 497, SDK 182 / 182, browser 91 / 91, `verify:cli` and full `pnpm verify` ALL PASSED (0 failures, 15 requests at the mock server). All 22 GIFs re-recorded.
- Not covered: the `cookies()` test uses a store of the same shape, not a live Next.js request scope; server-side items of the notes cannot be tested from this repo.

## [1.6.0] — 2026-12-02

Pinned: **cli 2.7.4 · sdk 2.2.0 · vue 1.3.4 · svelte 1.3.3 · astro 1.3.3 · angular 1.3.6**

### Changed
- `@eventra_dev/eventra-sdk` 2.1.2 → 2.2.0 ([npm](https://www.npmjs.com/package/@eventra_dev/eventra-sdk/v/2.2.0)): anonymous visitors merged into their user.
- `run-2.1.0.mjs` I1 and I4 no longer pin `2.1.x` and the one-argument `withUser` signature.

### Added
- `tools/sdk-feature-tests/run-2.2.0.mjs` (69 checks) and `browser-run-2.2.0.mjs` (35 checks, Chromium) for SDK 2.2.0; `tools/cli-feature-tests/run-2.7.4.mjs` (48 checks) for CLI 2.7.3 and 2.7.4 (nested const objects, rest tuple wrappers, what stays dynamic).
- Example `examples/identity/anonymous-merge` (`pnpm dev:anonymous`): a real page and an Express server showing the visitor id, the `eventra_aid` cookie, `withRequest()` at sign-in and `reset()` at sign-out.
- Findings 16 to 18 in [docs/FINDINGS.md](./docs/FINDINGS.md) and section 10 of [docs/CLI-LIMITATIONS.md](./docs/CLI-LIMITATIONS.md) with a table of what is not covered.

### Verified
- CLI 484 / 484, SDK 178 / 178, browser 91 / 91, `verify:cli` 0 failures, full `pnpm verify` ALL PASSED (0 CLI, 0 SDK failures, 15 requests at the mock server). All 22 GIFs re-recorded (new one for `identity/anonymous-merge`), `capture.py` knows the new example.
- CLI 2.7.2 against 2.7.4 on real repositories (same config): saleor-dashboard 0 to 32 events, midday 0 to 57 (with a `callee` rule), papermark, logto, dub and outline unchanged; table in docs/CLI-LIMITATIONS.md section 10. Server-side items of the release notes (migration, rollup, dashboard, retention) cannot be tested from this repo.
- Not covered, each pinned by a test: `withRequest(req).track()` is not found by the CLI (silent); a rest tuple with `...rest` and a plain array parameter are not followed (silent); a bare Next.js `cookies()` store is not read by `anonymousIdFromRequest()`.

## [1.5.3] — 2026-11-28

Pinned: **cli 2.7.4 · sdk 2.1.2 · vue 1.3.4 · svelte 1.3.3 · astro 1.3.3 · angular 1.3.6**

### Changed
- `@eventra_dev/eventra-cli` 2.7.3 → 2.7.4 ([npm](https://www.npmjs.com/package/@eventra_dev/eventra-cli/v/2.7.4))

_Nothing yet._

### Verified (automatic run)
CLI feature tests 436/436 · SDK feature tests 106/106 · `verify:cli` 23/23. Generated by the Auto-update workflow.

## [1.5.2] — 2026-11-27

Pinned: **cli 2.7.3 · sdk 2.1.2 · vue 1.3.4 · svelte 1.3.3 · astro 1.3.3 · angular 1.3.6**

### Changed
- `@eventra_dev/eventra-cli` 2.7.2 → 2.7.3 ([npm](https://www.npmjs.com/package/@eventra_dev/eventra-cli/v/2.7.3))

_Nothing yet._

### Verified (automatic run)
CLI feature tests 436/436 · SDK feature tests 106/106 · `verify:cli` 23/23. Generated by the Auto-update workflow.

## [1.5.1] — 2026-11-20

Pinned: **cli 2.7.2 · sdk 2.1.2 · vue 1.3.4 · svelte 1.3.3 · astro 1.3.3 · angular 1.3.6**

### Changed
- `@eventra_dev/eventra-cli` 2.7.1 → 2.7.2 ([npm](https://www.npmjs.com/package/@eventra_dev/eventra-cli/v/2.7.2))
- `@eventra_dev/eventra-sdk` 2.1.1 → 2.1.2 ([npm](https://www.npmjs.com/package/@eventra_dev/eventra-sdk/v/2.1.2))
- `@eventra_dev/cli-plugin-vue` 1.3.3 → 1.3.4 ([npm](https://www.npmjs.com/package/@eventra_dev/cli-plugin-vue/v/1.3.4))
- `@eventra_dev/cli-plugin-svelte` 1.3.2 → 1.3.3 ([npm](https://www.npmjs.com/package/@eventra_dev/cli-plugin-svelte/v/1.3.3))
- `@eventra_dev/cli-plugin-astro` 1.3.2 → 1.3.3 ([npm](https://www.npmjs.com/package/@eventra_dev/cli-plugin-astro/v/1.3.3))
- `@eventra_dev/cli-plugin-angular` 1.3.5 → 1.3.6 ([npm](https://www.npmjs.com/package/@eventra_dev/cli-plugin-angular/v/1.3.6))

_Nothing yet._

### Verified (automatic run)
CLI feature tests 436/436 · SDK feature tests 106/106 · `verify:cli` 23/23. Generated by the Auto-update workflow.

## [1.5.0] — 2026-11-16

Pinned: **cli 2.7.1 · sdk 2.1.1 · vue 1.3.3 · svelte 1.3.2 · astro 1.3.2 · angular 1.3.5**

### Changed
- `@eventra_dev/eventra-cli` 2.6.9 → 2.7.1 ([npm](https://www.npmjs.com/package/@eventra_dev/eventra-cli/v/2.7.1)); 2.7.0 came out the same morning and 2.7.1 the same afternoon, after the bugs below were reported
- `@eventra_dev/eventra-sdk` 2.0.14 → 2.1.1 ([npm](https://www.npmjs.com/package/@eventra_dev/eventra-sdk/v/2.1.1))
- `@eventra_dev/cli-plugin-angular` 1.3.4 → 1.3.5 ([npm](https://www.npmjs.com/package/@eventra_dev/cli-plugin-angular/v/1.3.5))
- `run-2.0.12.mjs` G2: the negative type check accepts `string | number | null | undefined`, since 2.1.0 allows `userId: null`.
- The browser test page reads the saved queue and leader keys by prefix: since SDK 2.1.1 they end with a hash of the API key.
- New permanent test files: `tools/cli-feature-tests/run-2.7.0.mjs`, `tools/sdk-feature-tests/run-2.1.0.mjs`, `tools/sdk-feature-tests/browser-run-2.1.0.mjs` (with `browser/plain.html`, the SDK without the spy `fetch`, for timing-sensitive checks).

### Verified (every client-side item of the release notes has its own test)
- SDK in a browser (Chromium): after `identify()` every following event carries the user, also after a reload, in tabs already open and in tabs opened later; an event tracked just before `reset()` keeps its user; `reset()` signs every tab out and removes the stored user; the user is stored per API key; `persistQueue: false` keeps it in memory and removes one stored earlier; ids that name nobody are refused with one warning.
- SDK on servers: `identify()` is ignored with one warning on Node, edge, Deno-style globals and Lambda; works in memory under React Native. `withUser()` events carry the user, share one queue and one request, 100 000 scopes take about 15 ms; `withUser(undefined / null / "undefined" / "null" / blank / NaN)` gives no user, never the user of `identify()`.
- Which user wins: `track({ userId })` > `withUser()` > `identify()`; `userId: null` sends without a user; empty or blank counts as not given; passing `userId` on every call works as before, with no new warnings.
- Development hint: exactly once at the 50th event without a user; on a server only with `NODE_ENV=development` (not production, test, staging or unset); in a real Vite dev server yes, in a real Vite production build no; off with `identifyHint: false`; React Native names `identify()`, servers name `withUser()`.
- CLI: `tracker.withUser(id).track()`, a scope in a variable, a typed `EventraScope` parameter, `?.track` and an untyped tracker are found; a scope on an untyped object is not (documented); your own `EventraScope` or `withUser` is not counted. `eventra check` prints the tip on stderr only when no SDK call can carry a user and nothing calls `identify()` / `withUser()`; never a failure, `--strict` included; silent when a file did not parse. Also tested from the 2.7.0 README: wrappers through `.call` / `.apply`, a template with one known value, a plugin installed under another name is refused before it runs, `send` names broken JSON, a broken Astro template expression is reported, Angular 1.3.4 errors give line and column, files far over `sync.maxFileSize` are refused by size.
- The docs section `https://eventra.dev/docs#sdk-identify` exists; the SDK description and README have no long dashes.
- Also from the new READMEs: `destroy()` no longer runs a retry that is waiting and reports what it cannot keep (Node, `persistQueue: false`) to `onEventsDropped`, while a browser keeps the queue in `localStorage`; an event another open tab announced is left to that tab (same key) and sent once; `send` prints retry progress on stderr.
- Suites: CLI 436 / 436, SDK 109 / 109, browser 56 / 56, `pnpm verify` 0 CLI and 0 SDK failures (15 TRACK HIT). `tools/auto-update.mjs finalize` now sums every test file's summary line (it read only the first one, so automatic runs reported 110 / 110 for the CLI).

### Found, and fixed upstream the same day
- SDK 2.0.13 / 2.1.0: the saved queue in `localStorage` was shared by every API key on the site, so an event of one Eventra project could be sent with another project's key, user id included (a tab with another key sent the event of a closed tab 15 s later; an instance created right after a delivery sent it again, because `await flush()` resolved before the saved copy was removed). This contradicted "another Eventra project on the same site never sees it". **Fixed in SDK 2.1.1**: queue, leader lock, diagnostics and channel are per API key, `flush()` clears what it delivered first, an old shared queue is taken once. Both scenarios are ordinary checks now.
- CLI 2.7.0: a wrapper declared with a TypeScript `this:` parameter lost its event through `.call` / `.apply`, silently. **Fixed in CLI 2.7.1.**
- SDK 2.1.0 README: the Browser and Serverless examples did not show `identify()` / `withUser()`. **Fixed in 2.1.1** (checked by `run-2.1.0.mjs`).
- `cli-plugin-angular` 1.3.4 README still described the error as `(line N)`. **Fixed in 1.3.5** (checked by `run-2.7.0.mjs`).

### Still open
- SDK: `track({ userId: "undefined" })` still sends the text; only `identify()` / `withUser()` refuse it. The "no longer counted as a user" fix is on the server, not testable here.
- `eventra check` tip: an options variable (`tracker.track(name, data)`) counts as "may pass a user", so most examples here never see the tip although they send no user.

### Not testable here
The overview notice about events without a user, hiding it for 30 days, the Unique Users card share, and how the server counts `"undefined"` (dashboard and ingestion).

## [1.4.5] — 2026-11-14

Pinned: **cli 2.6.9 · sdk 2.0.14 · vue 1.3.3 · svelte 1.3.2 · astro 1.3.2 · angular 1.3.4**

Automatic update by the Auto-update workflow (CLI 110/110, SDK 28/28, `verify:cli` 23/23 at that time); not covered by the full release-note tests, which were done on the next version.

### Changed
- `@eventra_dev/eventra-cli` 2.6.8 → 2.6.9 ([npm](https://www.npmjs.com/package/@eventra_dev/eventra-cli/v/2.6.9))
- `@eventra_dev/eventra-sdk` 2.0.13 → 2.0.14 ([npm](https://www.npmjs.com/package/@eventra_dev/eventra-sdk/v/2.0.14))
- `@eventra_dev/cli-plugin-angular` 1.3.3 → 1.3.4 ([npm](https://www.npmjs.com/package/@eventra_dev/cli-plugin-angular/v/1.3.4))

## [1.4.4] — 2026-11-14

Pinned: **cli 2.6.8 · sdk 2.0.13 · vue 1.3.3 · svelte 1.3.2 · astro 1.3.2 · angular 1.3.3**

### Changed
- `@eventra_dev/eventra-cli` 2.6.7 → 2.6.8, `@eventra_dev/eventra-sdk` 2.0.12 → 2.0.13, vue and angular plugins 1.3.2 → 1.3.3, svelte and astro plugins 1.3.1 → 1.3.2.
- The CLI suite points `EVENTRA_CONFIG_DIR` at a temp folder: since 2.6.8 `send --trust-endpoint` writes approvals to the user folder (`~/.config/eventra`), and the suite must not touch the real one. The old check "approval saved in `eventra.local.json`" now asserts the new place.
- SDK suites use `maxBatchSize: 500` instead of 1000 (2.0.13 caps it at 500 and warns on larger values).
- All 21 GIFs re-recorded on cli 2.6.8 / sdk 2.0.13. The recorder is now in the repo: `tools/record-gifs/record.sh`.

### Verified (every client-side item of the release notes has its own test)
- CLI (`run-2.6.8.mjs`, 47 checks): file names and server text printed as escapes; `.mts` / `.cts` without false syntax errors; a class of your own called `Eventra` is not counted; 20 000 calls of another analytics library scan in seconds (2.6.7 did not finish in 400 s); approvals live outside the repository, an old approval in `eventra.local.json` is not trusted and `send` explains why; `eventra.local.json` is not written through a symbolic link.
- Plugins: a line break in a template event name is reported in Vue, Svelte, Astro and Angular; Vue props named `class` / `for` / `default` / `new` work; many `<template` in one Vue file are fast; Astro tags with more than 1000 attributes and runs of unclosed `<script` are read in part with the reason.
- SDK (`run-2.0.13.mjs`, 12 checks; `browser-run-2.0.13.mjs`, 7 checks): SIGTERM/SIGINT end the process after the flush, also as PID 1 (exit 143; 2.0.12 stayed alive); an app's own listener keeps control; `exitOnSignal: false` keeps flush-only; `maxBatchSize` capped at 500 with a warning; unstorable names dropped without spoiling the batch; huge `properties` refused fast; starts under React Native and Deno style globals (2.0.12 threw); tab closed during a send loses nothing; saved queue capped near 1 MB.
- Suites: CLI 365 / 365, SDK 67 / 67, browser 26 / 26, `pnpm verify` 0 CLI and 0 SDK failures.

### Worth knowing
- After updating, `eventra send` to a self-hosted endpoint needs `eventra send --trust-endpoint` once more (by design in 2.6.8).
- A Node server that has no SIGTERM listener of its own now exits after the SDK's flush on `docker stop` / Ctrl+C. Set `exitOnSignal: false` for the old flush-only behaviour.
- The `maxBatchSize` warning calls 1000 "invalid" although it is just above the cap; cosmetic.

### Not testable here
Server-side items: separate SDK / CLI keys, member access, invite links, plan limits under load, sign-in and password reset limits, demo sessions, billing and plan cancellation, retention, ingestion during database or queue outages, deploys, emails, dashboard pages.

## [1.4.3] — 2026-11-10

Pinned: **cli 2.6.7 · sdk 2.0.12 · vue 1.3.2 · svelte 1.3.1 · astro 1.3.1 · angular 1.3.2**

### Changed
- `@eventra_dev/eventra-cli` 2.6.4 → 2.6.7, `@eventra_dev/eventra-sdk` 2.0.11 → 2.0.12, vue and angular plugins 1.3.0 → 1.3.2, svelte and astro plugins 1.3.0 → 1.3.1. 2.6.5 and 1.3.1 were tested first; 2.6.6, 2.6.7 and vue/angular 1.3.2 followed the same day.
- Every item of the upstream release notes (SDK flush/shutdown/Node 18/queue handling, CLI skipped-file reporting, deep-code files, Astro/Angular/Svelte/Vue parsing, `watch`, `send`, `init` for Nuxt/SvelteKit/Angular) now has its own test. Nothing is taken on trust.

### Fixed upstream, re-verified on 2.6.5
- Destructuring a hook result (`const { track } = useTrack()`) is followed without `@types/react`: the known gap pinned by the suite closed, so the check became positive. `docs/CLI-LIMITATIONS.md` updated.

### Added (tests)
- CLI suite 110 → 318 (`run-2.6.5-core.mjs`, `run-2.6.5-plugins.mjs`), SDK suite 28 → 55 (`run-2.0.12.mjs`, also green on Node 18.18, with a TypeScript `node16` fixture), browser suite 6 → 19 (`browser-run-2.0.12.mjs`).

### Fixed upstream after our report, re-verified on cli 2.6.7 / plugins 1.3.2
- Vue template and Angular template parse errors now name the line (`src/B.vue: Element is missing end tag. (line 3)`).
- `eventra send` no longer sends duplicates from `eventra.json` (2.6.6).
- A whitespace-only API key counts as missing: "API key required", no request is sent (2.6.7).
- `sync` warns about `sync.include` / `sync.exclude` of the wrong type (number, object, boolean); a single pattern as text stays valid (2.6.7).
- A missing plugin ends with `Install it in your project with: npm install -D <name>`; an installed plugin that throws shows its own error without the hint (2.6.7).

### Still open on 2.6.7 / 1.3.2
- Nothing from the release notes. (An earlier draft listed `check --fix` as not reporting wrong-typed values; that was a bug in our test, where `sync` rewrote `eventra.json` first. Corrected and confirmed on a fresh file for all seven keys.)

### Verified
- All SDK items hold: `flush()`, shutdown limit with a failing server, page close, Node 18, option warnings, mutation after `track()`, damaged queue, throwing callbacks, emoji cutting, number/`null` user id, `node16` types.
- CLI suite 110 / 110 (old), SDK suite 28 / 28, browser 6 / 6, `pnpm verify` 0 CLI and 0 SDK failures, `check --strict` on the Nuxt, Angular, Svelte, Astro and Vue examples shows no drift. `eventra init` in a Nuxt project points at the missing Vue plugin.

## [1.4.2] — 2026-11-06

Pinned: **cli 2.6.4 · sdk 2.0.11 · vue 1.3.0 · svelte 1.3.0 · astro 1.3.0 · angular 1.3.0**

### Changed
- `@eventra_dev/eventra-cli` 2.6.1 → 2.6.4 and `@eventra_dev/eventra-sdk` 2.0.9 → 2.0.11 (2.6.2 and 2.6.3 were never pinned on their own; 2.6.3 was tested first and its gaps were reported upstream). Plugins are unchanged at 1.3.0.
- `EVENTRA_ENDPOINT` now overrides the endpoint in `eventra.json`; the old test that pinned the opposite behavior now asserts the new one.
- `docs/CLI-LIMITATIONS.md`: hook helpers re-measured, `--strict` behavior on oversized files confirmed, endpoint/key notes updated.

### Fixed upstream after our report, re-verified on 2.6.4 / 2.0.11
- `check --strict` and `sync --strict` now fail on files over the size limit (2.6.3 exited 0). Breaking for CI with a big vendored file.
- `useCallback` helpers held as a property (`return { track: useCallback(...) }`) are found. Destructuring the hook result works on 2.6.4 only with `@types/react` installed (our first fixture had none, so it was recorded as a gap by mistake); without the types it is still missed, and an upstream fix for that is not published yet.
- SDK 2.0.11 logs one warning per instance when the endpoint answers with a redirect (`onDeliveryFailed` is deliberately not called); verified.

### Added (tests)
- CLI suite (90 → 109): `EVENTRA_ENDPOINT` priority, plain-http warning outside localhost (and none on localhost), 403 "key made for the SDK" hint without retry, `useCallback`/`useMemo` helpers from a hook (member and property forms found; destructuring found with `@types/react`, pinned as a known gap without it), `sync.maxFileSize` and `--strict` on an oversized file.
- SDK suite (24 → 28): plain-http warning on a remote host, no warning on loopback/https, a redirect is never followed (target receives nothing), and 2.0.11 warns once about it.

### Verified (local run)
CLI feature tests 109/109 · SDK feature tests 28/28 · SDK browser tests 6/6 · `pnpm verify`: 23 CLI + 15 SDK smoke, 0 failures.

### Upstream notes not reproduced here
Per-key access (SDK or CLI), role and invitation rules, usage counting, emails, analytics report timeout and sign-in hardening are server-side changes of the Eventra service and cannot be tested from this repo. The package diff of sdk 2.0.9 → 2.0.10 contains exactly: the plain-http warning, `redirect: "error"` on requests, and README text; 2.0.11 was verified by behavior, not by diff.

## [1.4.1] — 2026-11-04

Pinned: **cli 2.6.1 · sdk 2.0.9 · vue 1.3.0 · svelte 1.3.0 · astro 1.3.0 · angular 1.3.0**

### Changed
- `@eventra_dev/eventra-cli` 2.6.0 → 2.6.1 ([npm](https://www.npmjs.com/package/@eventra_dev/eventra-cli/v/2.6.1))
- Name rules follow cli 2.6.1: letters of any language, digits, space and `$ : _ . / - [ ] ( ) # @ + & , '` are accepted, `!` and other characters are rejected; the CLI suite checks truncation to 64, accepted real-world names (`Save & Continue`, `[Amplitude] Page Viewed`), rejection of `bad chars!@#$%` and the printed reason. Analytics fixtures lose `"bad name!"` again.
- Re-recorded all 21 GIFs on cli 2.6.1.

Upstream 2.6.1 release notes also list: fix for `eventra send` when a name was cut in the middle of a character, odd characters in names printed as plain escapes (verified: `\u202e`, `\x07`, `\u200b`), and event helpers handed back through `useCallback` (not reproduced for a plain SDK wrapper; see `docs/CLI-LIMITATIONS.md`). The upstream notes also say emoji are rejected, which corrects the 2.6.0 notes quoted under 1.4.0.

### Verified (local run)
CLI feature tests 90/90 · SDK feature tests 24/24 · SDK browser tests 6/6 · `pnpm verify`: 23 CLI + 15 SDK smoke, 0 failures.

## [1.4.0] — 2026-11-04

Pinned: **cli 2.6.0 · sdk 2.0.9 · vue 1.3.0 · svelte 1.3.0 · astro 1.3.0 · angular 1.3.0**

### Package updates
- `@eventra_dev/eventra-cli` 2.5.3 → 2.6.0 ([npm](https://www.npmjs.com/package/@eventra_dev/eventra-cli/v/2.6.0))
- `@eventra_dev/cli-plugin-vue` 1.2.5 → 1.3.0 ([npm](https://www.npmjs.com/package/@eventra_dev/cli-plugin-vue/v/1.3.0))
- `@eventra_dev/cli-plugin-svelte` 1.2.5 → 1.3.0 ([npm](https://www.npmjs.com/package/@eventra_dev/cli-plugin-svelte/v/1.3.0))
- `@eventra_dev/cli-plugin-astro` 1.2.4 → 1.3.0 ([npm](https://www.npmjs.com/package/@eventra_dev/cli-plugin-astro/v/1.3.0))
- `@eventra_dev/cli-plugin-angular` 1.2.4 → 1.3.0 ([npm](https://www.npmjs.com/package/@eventra_dev/cli-plugin-angular/v/1.3.0))

What the upstream release notes say changed (read as claims; the items marked verified were re-run here on 2026-11-04):
- `check` says "All good" only when events match and the scan was clean, otherwise "No drift, but the scan was not clean"; `--strict` fails on skipped files, syntax errors, rejected names and unresolved dynamic names (verified).
- The dynamic-name list is split into real dynamic names, each with a reason (`env`, `variable`, `template`, `call`, `expression`), and a separate "Inside a wrapper" list (verified).
- Event names are read the way the SDK sends them: over 64 chars is cut to 64, emoji and punctuation accepted, only empty or tab/newline names rejected (verified for length and punctuation).
- New `dynamicEvents` and `sync.maxFileSize` settings (`dynamicEvents` verified).
- Vue Options API props, React class components and props spread, Angular inline `template:` and a plugin note for `[event]` on plain elements, Svelte `{event}` and `event="a-{b}"`, Astro template-literal `event` (all verified); Astro `<script define:vars>` and Svelte/Astro `{...obj}` spread (not re-run here).

### Added
- CLI feature tests: `testDynamicReporting` (computed-name reasons, "Inside a wrapper" section, `dynamicEvents`, `check --strict` on dynamic names and syntax errors, `check` wording) and updated name rules (long names cut to 64, punctuation accepted).
- Svelte example now detects `svelte_shorthand_attr_click` (`{event}`) and `a-y` (`event="a-{b}"`), expected in `verify-all.sh`.
- `.github/workflows/release.yml`: pushing a `vX.Y.Z` tag now creates a GitHub Release automatically, with the matching section of this file as notes (`tools/release-notes.sh`). `v0.*` are marked pre-release.
- Auto-update dry run: `simulate_from` (pretend an older tag) and `dry_run` inputs on the workflow; the job summary previews the diff and release notes without committing, tagging or releasing.
- `.github/workflows/auto-update.yml` + `tools/auto-update.mjs`: daily check of npm for new `@eventra_dev/*` versions; on a new one it bumps all pins, runs `test:cli`, `test:sdk` and `verify:cli`, updates docs/CHANGELOG/VERSIONS, bumps the repo version, tags and releases — or opens an issue if tests fail.

### Fixed
- CI `verify:cli` failed on Nuxt (`nuxt_auto_import_click` missing) because the generated `.nuxt/` is no longer tracked: the Nuxt example now runs `nuxt prepare` on `postinstall` (and `verify-all.sh` falls back to it), and declares `"type": "module"`.

### Changed
- All 21 GIFs re-recorded on cli 2.6.0 (per-example `demo.gif`, `assets/demo.gif`, `assets/overview.gif`); the Vue session now runs on a throw-away copy of the example. `docs/DEMO.md` and `docs/CLI-LIMITATIONS.md` rewritten for 2.6.0 behavior.
- `tools/verify-all.sh` judges `eventra check` by its exit code: cli 2.6 prints "No drift, but the scan was not clean" instead of "All good" when dynamic names exist.
- Analytics fixtures: `"bad name!"` is now a found event (names are read the way the SDK sends them); fixture READMEs updated.
- Svelte example README: the `{event}` / `event="a-{b}"` gap is closed in cli-plugin-svelte 1.3.0.
- GitHub Actions: `actions/checkout` v7, `actions/setup-node` v7, `pnpm/action-setup` v6 (Node 24 runtime, removes the Node 20 deprecation warning) and runners pinned to `ubuntu-24.04` instead of `ubuntu-latest`.
- README rewritten without logo, badges or emoji (plain text and tables); icons/emoji removed from all docs; `assets/eventra-icon-animated.svg` deleted. Every example README now has the same CLI block (`EVENTRA_API_KEY`, `sync`, `check`) and a detected-events list regenerated from its `eventra.json` (Angular, React and Vue lists were stale).
- README no longer hard-codes test counts or a static test badge (the version badge reads the latest tag); `docs/TEST-RESULTS.md` marks the browser and SDK-smoke rows as manual.

### Verified (local run)
CLI feature tests 88/88 · SDK feature tests 24/24 · SDK browser tests 6/6 · `pnpm verify`: 23 CLI + 15 SDK smoke, 0 failures.

## [1.3.0] — 2026-11-04

Pinned: **eventra-cli 2.5.3 · eventra-sdk 2.0.9 · cli-plugin-vue 1.2.5 · cli-plugin-svelte 1.2.5 · cli-plugin-astro 1.2.4 · cli-plugin-angular 1.2.4**

### Added
- `LICENSE` (MIT, © 2026 Yuriy Korolik).
- Short presentation README with package table, compatibility matrix and test summary; the long research notes moved to `docs/FINDINGS.md`.
- `docs/TEST-RESULTS.md`, `docs/DEMO.md`, `docs/CLI-LIMITATIONS.md` (incl. how `~ dynamic` names are reported and what they mean).
- `demo.gif` in every example, `assets/overview.gif` (full `pnpm verify` run) and `assets/demo.gif` (Vue session) — all recorded from real command output.
- Scripts: `test:cli`, `test:sdk`, `verify:cli`, `use-version` / `versions`; `tools/use-version.sh`.
- CI now runs `test:cli`, `test:sdk` and `verify:cli` (previously only a `curl` against the mock server).
- FINDINGS #11 (CLI 2.5 warns about a committed `apiKey`) and a re-verification pass of the bug table.

### Changed
- All package pins bumped to the latest npm releases (see above); `minimumReleaseAgeExclude` trimmed to current versions.
- `eventra.json` in all examples now keeps `"apiKey": ""`; the CLI reads `EVENTRA_API_KEY` (set to `test` by `tools/verify-all.sh`). `eventra.local.json` is gitignored.
- SDK `apiKey` in example source is read from the environment with a `"test"` fallback (`EVENTRA_API_KEY`, `NEXT_PUBLIC_…`, `VITE_…`, `PUBLIC_…`).
- `tools/verify-all.sh` is portable (no hard-coded nvm path, `mktemp` log) and supports `VERIFY_MODE=cli`.
- Vercel example: Next 14 → 15 (+ react/react-dom 19); GA4 fixture: explicit `react-dom` 18 — removes peer warnings.
- SDK feature tests count the expected "multiple SDK instances" warning instead of printing it 21 times.

### Fixed
- NestJS example failed to compile once `process.env` was used — added `@types/node`.

### Removed
- Generated `.nuxt/` and `.astro/` files that were tracked in git; `.astro/`, `.angular/`, `.output/` added to `.gitignore`.

### Verified (cli 2.5.3 / sdk 2.0.9)
CLI feature tests 74/74 · SDK feature tests 24/24 · browser 6/6 · `pnpm verify` 23 CLI + 15 SDK, 0 failures.

## [1.2.0] — 2026-10-27
Pinned: cli 2.5.0 · sdk 2.0.6 · plugins vue/astro/svelte/angular 1.2.2
- Updated examples to cli 2.5.0 and plugins 1.2.2; stress-test results for props of any name (71 component/usage pairs).

## [1.1.1] — 2026-10-26
Pinned: cli 2.4.0 · sdk 2.0.6 · plugins 1.2.1
- Plugins bumped to 1.2.1.

## [1.1.0] — 2026-10-26
Pinned: cli 2.4.0 · sdk 2.0.6 · plugins 1.2.0
- CLI bumped to 2.4.0; stress-test results updated.

## [1.0.0] — 2026-10-26
Pinned: cli 2.3.2 · sdk 2.0.6 · plugins 1.2.0
- First tagged release: all examples (frontend, backend, runtimes, analytics), CLI/SDK feature suites, props-of-any-name stress-test results.

## [0.7.0] — 2026-10-16
Pinned: cli ^2.3.1 · sdk ^2.0.6 · plugins ^1.1.0
- Examples updated for CLI 2.3.x and plugins 1.1.0.

## [0.6.0] — 2026-10-08
Pinned: cli ^2.1.0 · sdk ^2.0.5 · vue ^1.0.6 · astro/svelte ^1.0.3 · angular ^1.0.3
- Added third-party analytics examples (PostHog, Segment, Amplitude, GA4) and the four `tools/analytics-fixture-*` projects (CLI `sinks`, introduced in CLI 2.1.0).

## [0.5.0] — 2026-09-04
Pinned: cli ^2.0.8 · sdk ^2.0.4 · vue ^1.0.4 · astro/svelte ^1.0.1 · angular ^1.0.2
- Added `@eventra_dev/cli-plugin-angular` and fixed related example bugs.

## [0.4.0] — 2026-08-21
Pinned: cli ^2.0.7 · sdk ^2.0.4 · vue ^1.0.3 · astro/svelte ^1.0.1
- Added `tools/cli-feature-tests` and `tools/sdk-feature-tests`; Vue/Astro/Svelte plugins; READMEs rewritten; build and test fixes.

## [0.3.0] — 2026-07-28
Pinned: cli ^2.0.0 · sdk ^2.0.0 · vue ^1.0.0
- Moved to CLI 2.x / SDK 2.x and the Vue plugin; added `tools/verify-all.sh`.

## [0.2.0] — 2026-04-30
Pinned: cli ^0.1.16 · sdk latest
- CLI integrated into the examples (`eventra.json` per example).

## [0.1.0] — 2026-04-20
Pinned: sdk latest
- Initial set: backend (Node, Express, Fastify, Hono, NestJS), frontend (React, Vue, Svelte, Astro, Next, Nuxt, Vanilla), runtimes (Cloudflare, Vercel) and the mock server.

[Unreleased]: https://github.com/and-1991/eventra-examples/compare/v1.8.1...HEAD
[1.8.1]: https://github.com/and-1991/eventra-examples/compare/v1.8.0...v1.8.1
[1.8.0]: https://github.com/and-1991/eventra-examples/compare/v1.7.0...v1.8.0
[1.7.0]: https://github.com/and-1991/eventra-examples/compare/v1.6.1...v1.7.0
[1.6.1]: https://github.com/and-1991/eventra-examples/compare/v1.6.0...v1.6.1
[1.6.0]: https://github.com/and-1991/eventra-examples/compare/v1.5.3...v1.6.0
[1.5.3]: https://github.com/and-1991/eventra-examples/compare/v1.5.2...v1.5.3
[1.5.2]: https://github.com/and-1991/eventra-examples/compare/v1.5.1...v1.5.2
[1.5.1]: https://github.com/and-1991/eventra-examples/compare/v1.5.0...v1.5.1
[1.5.0]: https://github.com/and-1991/eventra-examples/compare/v1.4.5...v1.5.0
[1.4.5]: https://github.com/and-1991/eventra-examples/compare/v1.4.4...v1.4.5
[1.4.4]: https://github.com/and-1991/eventra-examples/compare/v1.4.3...v1.4.4
[1.4.3]: https://github.com/and-1991/eventra-examples/compare/v1.4.2...v1.4.3
[1.4.2]: https://github.com/and-1991/eventra-examples/compare/v1.4.1...v1.4.2
[1.4.1]: https://github.com/and-1991/eventra-examples/compare/v1.4.0...v1.4.1
[1.4.0]: https://github.com/and-1991/eventra-examples/compare/v1.3.0...v1.4.0
[1.3.0]: https://github.com/and-1991/eventra-examples/compare/v1.2.0...v1.3.0
[1.2.0]: https://github.com/and-1991/eventra-examples/compare/v1.1.1...v1.2.0
[1.1.1]: https://github.com/and-1991/eventra-examples/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/and-1991/eventra-examples/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/and-1991/eventra-examples/compare/v0.7.0...v1.0.0
