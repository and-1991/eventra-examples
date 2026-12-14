# Test results

Last full local run (CLI, SDK, browser, `pnpm verify`): **2026-12-14**, all green: 0 CLI and 0 SDK failures (cli 2.8.0, sdk 2.3.1) (Node 22.12.0, pnpm 10.22.0, Linux).

## Package versions under test

| Package | Version |
|---|---|
| `@eventra_dev/eventra-cli` | 2.8.0 |
| `@eventra_dev/eventra-sdk` | 2.3.1 |
| `@eventra_dev/cli-plugin-vue` | 1.3.8 |
| `@eventra_dev/cli-plugin-svelte` | 1.3.6 |
| `@eventra_dev/cli-plugin-astro` | 1.3.6 |
| `@eventra_dev/cli-plugin-angular` | 1.3.10 |

## Summary

| Suite | Command | Result |
|---|---|---|
| CLI feature tests (core detection, casts, cross-file, hooks, watch, check, send) | `pnpm test:cli` | **692 / 692** (109 + 170 + 36 + 47 + 71 + 60 + 72 + 104 + 23) |
| SDK feature tests (batching, retry, circuit breaker, idempotency, lifecycle, runtimes, 2.0.12, 2.0.13, 2.1.0, 2.2.0 and 2.2.5 notes, 2.3.0 `enabled` / `defaultProperties` / `flush()` result / typed names, Node 18, TypeScript `node16`, signals, PID 1, users, anonymous ids) | `pnpm test:sdk` | **230 / 230** (28 + 27 + 12 + 42 + 73 + 22 + 26; also 27 / 27 on Node 18.18, which takes about 4.5 minutes) |
| SDK browser tests (Chromium: persistence, multi-tab, keepalive, visibilitychange) — *manual* | `pnpm --filter sdk-feature-tests test:browser` | **105 / 105** (6 + 13 + 7 + 30 + 35 + 14: page close, damaged `localStorage`, `null` user id, tab closed during a send, storage cap, `identify()` across reloads and tabs, queue per API key, legacy queue, Vite dev hint, anonymous id: cookie, storage, tabs, `reset()`, modes, damaged values, old API fallback; 2.3.1: turning an option off removes what an earlier visit stored) |
| Example matrix: `eventra sync` + `check` + expected-events | `pnpm verify:cli` | **41 / 41** |
| Example matrix: SDK smoke — real `POST` reaches mock server — *manual* | `pnpm verify` | **32 / 32** (Electron only with a display) |

CLI test groups: core detection, send, casts, check exit codes, watch, cross-file, lazy hooks, hooks via useCallback/useMemo, maxFileSize, strict on oversized files, and one section per claim of the 2.6.5 / 1.3.1 2.6.8 / 1.3.3 and 2.7.x / 1.3.5 release notes (`run-2.6.5-core.mjs`, `run-2.6.5-plugins.mjs`, `run-2.6.8.mjs`, `run-2.7.0.mjs`, `run-2.7.4.mjs`, `run-2.7.11.mjs`, `run-2.7.12.mjs`), and one for the unannounced 2.8.0 / angular 1.3.10 changes (`run-2.8.0.mjs`). Gaps found here are pinned in tests that fail when upstream fixes them; #16 and #17 were fixed in 2.2.1 / 2.7.5, #18 in part: [FINDINGS #16 to #18](./FINDINGS.md), [CLI-LIMITATIONS sections 10 and 11](./CLI-LIMITATIONS.md). The CLI suites must run without `EVENTRA_API_KEY` in the environment (the `send` key tests check its absence).

## Example matrix (`pnpm verify`)

| Area | Examples | CLI sync/check | SDK smoke |
|---|---|---|---|
| Frontend | react, vue, svelte, vanilla, next, nuxt, astro, angular, preact, remix, solidstart, qwik, sveltekit, gatsby | all pass | all pass |
| Backend | node, express, fastify, hono, nestjs, koa, adonisjs | all pass | all pass |
| Runtimes | cloudflare, vercel, aws-lambda, netlify, bun, deno, electron | all pass | all pass |
| Mobile | react-native (Expo; the smoke runs the tracker with `navigator.product = "ReactNative"`) | all pass | all pass |
| Tooling | monorepo, ci (`pnpm test:ci-branches`), package-managers (`pnpm test:package-managers`, network) | all pass | all pass |
| Analytics sinks | posthog, segment, amplitude, ga4, ga4-script-tag, openpanel | all pass | — (CLI-only) |
| Analytics fixtures (`tools/analytics-fixture-*`) | same four, adversarial call shapes | all pass | — |

## Plugin coverage

| Plugin | Example | Events detected | Notes |
|---|---|---|---|
| vue | vue, nuxt | 27 (vue), 19 (nuxt) | SFC script/template, slots, `v-for`/`v-if`, external script/template; Options API props since 1.3.0; Nuxt components with no `import` and `data-analytics` attribute rules since 1.3.8 |
| svelte | svelte, sveltekit | 29 (svelte), 8 (sveltekit) | `{#if}`/`{#each}`/`{#await}`/`{#key}`/slots; `{event}` shorthand and `event="a-{b}"` found since 1.3.0 |
| astro | astro | 22 | frontmatter, template `event=` (incl. template literals), body `<script>` since 1.3.0 |
| angular | angular | 22 | `event=""`, `[attr.event]`, inline `template:` since 1.3.0; interpolated `attr.event="{{ x }}"` since 1.3.9 |

## Open items / known limitations

Full list with evidence levels: [CLI-LIMITATIONS.md](./CLI-LIMITATIONS.md). Highlights:

- Computed event names (env, variable, template, call) are not resolved; declare them in `dynamicEvents`.
- `check` no longer prints `All good` when dynamic names exist (cli 2.6.0); judge it by exit code.
- Upstream peer warning from Nuxt's CLI (`cac@^6.7.14`, found 7.0.0) is not ours.
- The SDK warns once while several instances are alive (once per crowd since 2.2.3).
- `cli-plugin-angular` 1.3.9 fixed [FINDINGS #22](./FINDINGS.md); `angular_input_any_name` is expected again.
- Open since cli 2.7.12 / plugins 1.3.8 and 1.3.6 ([FINDINGS #23 to #26](./FINDINGS.md)): a `const` object through a namespace or `import * as`; two Vue or Svelte components with no `import` and a same-named variable (the second bound event is lost silently); a dotted `nameProperty` filled from a parameter one level down; a shorthand property in a `sinks` rule call inside a wrapper also listed as dynamic.
- A non-empty `dynamicEvents` makes `check --strict` ignore every dynamic name. The 1.7.0 examples do not declare one; the 1.8.0 examples with an `event="..."` click listener (Preact, Remix, SolidStart, Qwik, SvelteKit, Gatsby) list exactly their attribute names there.
- Open since 1.8.0 ([FINDINGS #27, #28](./FINDINGS.md)): the SDK labels batches from Bun and Deno `runtime: "node"`; the `posthog` preset finds `usePostHog()` from `posthog-react-native`, which its README does not list.

History of bugs found and their status: [FINDINGS.md](./FINDINGS.md).
