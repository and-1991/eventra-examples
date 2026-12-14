# What the CLI does not cover

Static analysis cannot see everything. This is the consolidated list of known gaps for `eventra-cli` and its plugins, so you can set expectations before a demo or a migration.

**Current versions:** eventra-cli 2.8.0 (Node 20.19+), eventra-sdk 2.3.1, cli-plugin-vue 1.3.8, cli-plugin-svelte/astro 1.3.6, cli-plugin-angular 1.3.10.

**Evidence level:**
- **verified** = re-run in this repo by the CLI feature suite, an example, or a throw-away fixture; the whole suite last ran on 2.8.0 (2026-12-14).
- **changelog** = stated in the upstream release notes, not re-run here.
- **earlier** = measured on 2.5.x in the stress test ([FINDINGS.md](./FINDINGS.md#stress-test-props-of-any-name-cli-250--plugins-122-2026-10-27)) and not repeated; the generator for those 71 component/usage pairs is not in the repo.

## 1. Names that are not static

| Gap | Behavior | Workaround | Evidence |
|---|---|---|---|
| Event name computed at runtime (`track(getName())`, `track(process.env.X)`, `track(variable)`, `` track(`a_${x}`) ``) | Listed under "Dynamic event names" with a reason (`env`, `variable`, `template`, `call`, `expression`), not added to `events` | Use constants/literals, or declare the possible names in `dynamicEvents` in `eventra.json` | verified |
| Remote imports (`https://esm.sh/...`), dynamic `import()` | Computed names; same handling | `dynamicEvents` | changelog |
| Nuxt `useNuxtApp().$trackFeature(...)` (runtime injection) | Not discovered by default | Add a `sinks` rule `{ "callee": "$trackFeature" }` or import a tracker module statically | changelog (rule), verified (default miss, Nuxt example) |
| Wrapper whose event is the **2nd** argument (`trackFeature(app, name)`) | Wrapper not recognized | Put the name first | earlier |
| Name over 64 chars | Cut to 64 characters, never inside an emoji (2.8.0) | Keep names short | verified |
| Any character the SDK sends (emoji, `!`, `?`, `%`, a tab, letters of any language) | Accepted since 2.8.0, the SDK's own rule: NUL and line breaks are removed, the name is trimmed. 2.6.1 to 2.7.12 rejected everything outside letters, digits, space and `$ : _ . / - [ ] ( ) # @ + & , '`, so such an event reached the dashboard without being in the catalog | | verified (`run-2.8.0.mjs` section 1) |
| Name that is empty after that cleaning (`track("   ")`) | Not in `events`, listed with file and line; `check --strict` fails. The SDK drops such an event too | Rename the event | verified |

### 1a. How "dynamic" names are reported (2.6.0)

`eventra sync` / `check` print two separate lists. Verified on a fixture (`tools/cli-feature-tests/fixtures/dynamic-reporting`):

| Call in source | Printed as | In `events`? |
|---|---|---|
| `track("literal")`, constant, enum, `wrap("x")` | nothing (found) | yes |
| `track(cond ? "a" : "b")` | `~ ... (resolved: a, b)` | yes, both branches |
| `track(process.env.NAME)` | `~ ... [env: read from the environment]` | no |
| `track(variable)` | `~ ... [variable: a variable with no known value]` | no |
| `` track(`user_${x}`) `` | `~ ... [template: a template string with a part that is not known]` | no |
| `track(getName())` | `~ ... [call: the result of a call]` | no |
| `function wrap(name){ tracker.track(name) }` (the wrapper's own forwarding call) | under a separate heading, **"Inside a wrapper (each caller is checked on its own)"** | no (the real names are at the call sites) |

What this means:
1. A runtime value is never guessed. Until you list it in `dynamicEvents` it stays invisible to `check` and `send`.
2. Before 2.6.0 the forwarding call inside a wrapper looked exactly like a real runtime name; now it is listed apart and the reason is printed.
3. `check` exits 0 with dynamic names present, but no longer prints `All good`: it prints `No drift, but the scan was not clean: N dynamic event names.` `check --strict` exits 1 on dynamic names, skipped files, syntax errors and rejected names. Names declared in `dynamicEvents` count as found and stop failing `--strict`.

## 2. Framework dialects

2.6.0 / 1.3.0 closed most of the gaps measured in the 2.5.x stress test (64/71 events found). Status of each former gap:

| Area | Former gap | Now | Evidence |
|---|---|---|---|
| React | Props spread through another component (`{...props}`); class components (`this.props.x`) | Both found | verified (throw-away fixture: `t26_react_class`, `t26_react_spread`) |
| Vue | Options API props | Found | verified (`t26_vue_options`) |
| Vue | `v-bind="obj"` | Followed | changelog |
| Svelte | `event="a-{b}"` interpolation, `{event}` shorthand | Both found (`a-y`, `svelte_shorthand_attr_click` in the Svelte example) | verified |
| Svelte | `{...obj}` spread | Followed | changelog |
| Astro | `event={`...${x}`}` template literal | Found (`t26_astro_tpl_x`) | verified |
| Astro | `<script>` tag in the **body** | Now scanned (`trackFeature` call found) | verified |
| Astro | `<script define:vars>` | Read | changelog |
| Astro | `{...obj}` spread | Followed | changelog |
| Angular | Inline `template: "..."` | Read (`t26_ng_inline`) | verified |
| Angular | `[event]` on a plain element does not compile (`NG8002`) | Still invalid in Angular, but the plugin now warns: `[event] on <button> is a property binding that Angular rejects (NG8002) ... write [attr.event] instead` | verified |

Not re-measured: the stress-test counts per framework (the generator is not in the repo). Detection was conservative in 2.5.x (0 false positives in 71 pairs); that has not been re-measured on 2.6.0.

Hook helpers (re-measured on 2.6.5, cli suite `hook-callback`): a function a hook hands back through `useCallback` or `useMemo` is found when it is called as a member of the hook result (`const h = useTrack(); h.track("x")`, `useTrack().track("x")`), including the property forms `return { track: useCallback(...) }` and `const api = { track: useCallback(...) }; return api` (fixed in 2.6.4; on 2.6.3 the property forms were missed). Destructuring the result (`const { track } = useTrack()`) is followed since 2.6.5, with or without the `react` types installed (on 2.6.4 it worked only with `@types/react`; without them `useCallback`/`useMemo` return `any` and the event was missed). The suite checks both cases. A plain returned function (no `useCallback`) is followed in both forms.

## 3. Reporting and exit codes

- `check` prints `All good` only for a clean scan. With dynamic names it prints `No drift, but the scan was not clean` and still exits 0; `--strict` exits 1 (verified).
- Skipped files, syntax errors and rejected names are listed in the closing summary; `--strict` fails on them. A syntax error fails `--strict` (verified); files over the size limit (2,000,000 characters by default, raise it with `sync.maxFileSize`) are ignored with a warning and, since 2.6.4, **do** fail `--strict` (on 2.6.3 they exited 0; verified, CLI suite `maxFileSize`). Breaking for CI with a vendored or generated file over the limit: put it in `sync.exclude` or raise `sync.maxFileSize`.
- A closing line such as `The scan was not clean: ...` goes to **stderr**; scripts that capture only stdout will not see it.
- Tools that grep for `All good` (for example older versions of `tools/verify-all.sh`) break on 2.6.0; judge `check` by its exit code.

## 4. Config and security behavior (by design, easy to trip over)

- A non-empty `"apiKey"` in a committed `eventra.json` triggers a warning; use `EVENTRA_API_KEY` or gitignored `eventra.local.json` (verified).
- `EVENTRA_ENDPOINT` takes priority over `endpoint` in `eventra.json` since 2.6.3: when set and not empty, events and the API key go there, and the one-time `--trust-endpoint` approval is not needed. On 2.6.2 and earlier the variable only skipped the approval and the request still went to the committed endpoint (verified on 2.6.3, CLI suite).
- `send` prints a warning when the endpoint is plain `http` outside localhost (2.6.3); it still sends. `127.0.0.2` counts as outside localhost (verified).
- A 403 whose body says the key is "not valid for this endpoint" makes `send` print how to get a key with CLI access, and does not retry (2.6.3, verified against a mock). Which access a key has (SDK or CLI) is set in the dashboard; that part is not testable from this repo.
- The API key prompt is a password prompt: what you type is shown as `*` (2.6.3, verified in a pseudo-terminal).
- A changed `endpoint` re-blocks `send` until re-approved (verified).
- A non-default `endpoint` in `eventra.json` needs local approval before `send` (since 2.6.8 kept in the user folder, not in `eventra.local.json`; see section 8); `EVENTRA_API_KEY` set in your shell overrides `eventra.local.json` (key priority is tested in the CLI suite; do not export a key when running that suite).

## 5. Third-party `sinks`

Presets: `posthog`, `segment`, `amplitude`, `ga4`. Anything else needs a custom `{ "callee": "...", "nameArg": N }` rule. The adversarial fixtures in `tools/analytics-fixture-*` cover wrappers, re-exports, legacy `amplitude-js`, `gtag`, `@next/third-parties` and `vue-gtag` (verified, all four pass); other shapes (for example a client built by a factory) were not tested.

## 7. Claims of the 2.6.5 / 1.3.1 release notes, all hold on 2.6.7 / 1.3.2 (2026-11-10)

Every item of those notes has a test (`tools/cli-feature-tests/run-2.6.5-core.mjs`, `run-2.6.5-plugins.mjs`, `tools/sdk-feature-tests/run-2.0.12.mjs`). The SDK items all hold. Four things that did not hold on 2.6.5 / 1.3.1 were fixed after our report and are now ordinary checks: `send` skips duplicates from `eventra.json` (2.6.6), Vue and Angular template errors name the line (plugins 1.3.2), a whitespace-only API key is treated as missing with "API key required" (2.6.7), and `sync` warns about a `sync.include` / `sync.exclude` that is a number, object or boolean (2.6.7; a single pattern as text stays valid on purpose). A missing plugin now ends with `Install it in your project with: npm install -D <name>` (2.6.7); a plugin that is installed but throws while loading shows its own error without that hint.

Nothing from the notes is left open. (An earlier version of this section claimed that `check --fix` does not report wrong-typed values. That was a mistake in our test: `sync` had already rewritten `eventra.json` before `check --fix` ran. On a fresh file `check --fix` and plain `check` report every wrong-typed key, as the notes say.)

Also measured, not promised by the notes: `const { track } = t`, `t.track.bind(t)` and `.apply` are not followed; a bare directory such as `"src"` in `include` matches nothing; an unanchored `*.test.ts` in `exclude` misses nested files; an absolute path in `exclude` is ignored. The "large Angular folders scan much faster" claim cannot be compared here (the old plugin cannot be loaded); 150 components take 1.7 s and 600 take 4.8 s, and the suite bounds that.

## 8. Claims of the 2.6.8 / 1.3.3 release notes, all hold (2026-11-14)

Each client-side item has a test (`tools/cli-feature-tests/run-2.6.8.mjs`, `tools/sdk-feature-tests/run-2.0.13.mjs`, `browser-run-2.0.13.mjs`):

- File names and server text are printed as plain escapes (`src/evil\x1b[31mRED\x07.ts`), in `sync`, `check` and `send`, including error bodies.
- A line break inside a template event name (Vue, Svelte, Astro, Angular) is listed under "event names the CLI cannot accept" instead of being recorded cut at the line break. (Since 2.8.0 the line break is removed as the SDK does and the name is kept: `vue_line\nbreak` is `vue_linebreak`; `run-2.6.8.mjs` section 6.)
- 20 000 calls of another analytics library in one file: more than 400 s on 2.6.7 (stopped), about 2-4 s on 2.6.8.
- `.mts` / `.cts` with generics and `<T>value` casts: no false syntax errors. A class of your own named `Eventra` (local or imported) is not counted.
- Vue: props named `class`, `for`, `default`, `new` no longer break the component; 40 000 `<template` in one file scan in about 1.4 s. Astro: a tag with more than 1000 attributes (or a run of unclosed `<script`) is read in part with the reason, the frontmatter still is.
- `eventra send --trust-endpoint` stores the approval in `$EVENTRA_CONFIG_DIR`, else `$XDG_CONFIG_HOME/eventra`, else `~/.config/eventra` (`trusted-endpoints.json`, mode 600, keyed by the project's real path). **An approval in `eventra.local.json` from an older CLI is no longer trusted**: `send` stops with "not locally approved" and explains why; approve once more. `eventra.local.json` now holds only the key, is written with mode 600 and never through a symbolic link.
- SDK: `exitOnSignal` defaults to `true`: with no other listener SIGTERM/SIGINT end the process after the flush; as PID 1 (`docker stop`) it exits with 143 (2.0.12 stayed alive); with an app listener the app keeps control; `exitOnSignal: false` restores flush-only. `maxBatchSize` above 500 is capped with a warning (the wording says "invalid (2000), using 500"). Names of only NUL / line breaks / lone surrogates are dropped without spoiling the batch; inside a name those characters are removed. Very large `properties` are refused faster (1M keys: about 0.35 s against 0.7 s on 2.0.12). The SDK starts with React Native and Deno style globals (2.0.12 threw). In Chromium, closing a tab while a send is in flight loses nothing, and the saved queue stays under about 1 MB of text (newest events kept).

Server-side items of the notes (keys per purpose, member access, plan limits, sign-in, billing, retention, ingestion resilience, dashboard) cannot be tested from this repo.

## 9. Claims of the 2.7.x / SDK 2.1.x / angular 1.3.x release notes, all hold (2026-11-16)

Each client-side item has a test (`tools/cli-feature-tests/run-2.7.0.mjs`, `tools/sdk-feature-tests/run-2.1.0.mjs`, `browser-run-2.1.0.mjs`). Two things found on 2.7.0 / 2.1.0 were fixed the next day and are now ordinary checks (below).

- `withUser()` is found as `tracker.withUser(id).track("x")`, `const s = tracker.withUser(id); s.track("x")`, `?.track`, a parameter typed `EventraScope`, and on a tracker typed `any`. Not found (documented): a scope kept on an untyped object (`req.tracker.track("x")`). An interface or class of your own called `EventraScope`, or with a `withUser` method, is not counted. A `withUser(id).track(name)` inside a function with a `name` parameter becomes a wrapper, like `track()`.
- `eventra check` tip: printed on stderr when the code calls the SDK's `track()`, no call can carry a user and nothing calls `identify()` / `withUser()`. It is hidden by `userId` written out (also `null`, a shorthand or a getter), a spread, an options variable, `identify()` in any file (also inside a Vue SFC), or a `withUser()` even if its scope is unused. `reset()` alone, `userId` inside `properties`, an `identify()` of your own class, and a wrapper that does not forward a user still show it. Never a failure, `--strict` included; a failing `check` still fails and still shows it; `sync` never prints it; a file with syntax errors hides it. On this repo it shows for the Angular and Vercel examples and the four analytics fixtures; the other examples pass an options variable (`tracker.track(name, data)`), which counts as "may pass a user".
- From the 2.7.0 README (not in the notes): a wrapper called through `.call(this, "x")` or `.apply(this, ["x"])` (array written in place) is followed; an array in a variable or a spread before the name is not. `t.track.call(t, "x")` is found, `t.track.apply(t, ["x"])` is not. A template whose parts each have one known value is that one name, not dynamic. A plugin whose installed `package.json` names another package (npm alias) is refused before any of its code runs; a folder claiming the official name is still loaded (documented). `send` with broken JSON in `eventra.json` says so instead of "not found". A broken Astro template expression (`onclick={() => t.track("x"}`) is listed as "the code built from the template does not parse" and fails `--strict`. A file more than three bytes per allowed character over `sync.maxFileSize` is refused by size; a multi-byte file under the character limit is still read.
- Angular 1.3.4 / 1.3.5: expression errors give line and column, `(line 3, column 20)` for an external template and `(line 2, column 20 of the template)` for an inline one (1-based; the plugin README says so since 1.3.5; 1.3.3 left the compiler's own 0-based `template.html@L:C` in the message, per the diff of the published packages).
- Fixed in 2.7.1: a wrapper declared with a TypeScript `this:` parameter (`function f(this: X, name: string)`) was losing its event through `.call` / `.apply`, silently; the `this:` parameter is no longer counted as an argument (verified for a plain call, `.call`, `.apply`, and a second parameter) ([FINDINGS #15](./FINDINGS.md#test-coverage--known-issues)).

## 10. Claims of the 2.7.3 / 2.7.4 / SDK 2.2.0 release notes (2026-12-02)

Tests: `tools/cli-feature-tests/run-2.7.4.mjs`, `tools/sdk-feature-tests/run-2.2.0.mjs`, `browser-run-2.2.0.mjs`; a runnable story in [`examples/identity/anonymous-merge`](../examples/identity/anonymous-merge). The server-side items of the notes (migration, rollup, merge rules, dashboard switch, audit log, owner-only routes, retention) cannot be tested from this repo.

What holds:

- Nested constants (2.7.3): `E.A.name`, `E.A.B.C.name`, element access on any step, imports and re-exports, `as const`, a later key winning over an earlier one. One name is found per catalog entry that is actually used; unused entries are not events.
- Rest tuple wrappers (2.7.4): `...[event, props]: [string, object?]`, an argument before the rest parameter, a hole (`...[, event]`), an object pattern inside the tuple, a local alias, arrow functions and class methods.
- SDK 2.2.0 in Chromium: the anonymous id is created, kept in localStorage and in the `eventra_aid` cookie (path `/`, `SameSite=Lax`, about a year, not HttpOnly), sent with every event, shared by tabs, replaced by `reset()` in every tab; `persistQueue: false`, `anonymousIdCookie: false` and `anonymousId: false` do what the options table says; a damaged id in storage or in the cookie is replaced. On servers `withRequest()`, `withUser(id, { anonymousId })` and `track({ anonymousId })` carry the ids with the documented priority, invalid ids are not sent, `anonymousIdFromRequest()` reads a Node or Express request, a Fetch `Request`, `Headers`, the cookie text and never throws. An API that refuses the field (400 or 422) gets one retry without it, and the page stays without it; another refusal costs one extra request and is dropped; a batch with no id makes no extra request.

What stays dynamic on purpose (reported, never guessed): `let` / `var` objects, a value from a call, a computed key, an object spread the scan cannot see, a cycle, a chain longer than 8 steps. The flat-object branch still resolves a `let` object (the new branch requires `const`; upstream left them different).

What was not covered on 2.7.4 / 2.2.0 and changed the same day (2.7.5 / 2.2.1, section 11), and what still is not covered:

| Not covered | Behaviour now | Where |
|---|---|---|
| `tracker.withRequest(req, id).track("x")` | **found since 2.7.5** ([FINDINGS #17](./FINDINGS.md)) | `run-2.7.4.mjs` section 6 |
| `anonymousIdFromRequest(await cookies())` with a bare Next.js store | **read since 2.2.1** ([FINDINGS #16](./FINDINGS.md)); a Promise still gives `undefined` | `run-2.2.0.mjs` A1b to A1f |
| Rest tuple with its own `...rest`, plain array parameter `([event])` | names behind them are **still not followed**, but **reported** since 2.7.5 with cause `pattern` ([FINDINGS #18](./FINDINGS.md)) | section 4 |
| `args[0]` on a rest array, `track(category, action)` building one name from two arguments | reported as dynamic | section 4 |
| A constant inside a `namespace` | not followed (reported as dynamic) | section 1 |
| Safari's 7-day cap on storage written by script | not testable in Chromium (listed upstream) | - |
| Dashboard switch, owner-only routes, retention of links, audit log, event deletion | server side, no access from here | - |

### Real third-party repositories, CLI 2.7.2 against 2.7.4 (2026-12-02)

Shallow clones of public repositories (commits in the second column), scanned with the published CLI after `eventra init -y` in a fresh copy each time. Event lists were compared with `diff`.

| Repository | Commit | Sinks | 2.7.2 | 2.7.4 | Comment |
|---|---|---|---|---|---|
| saleor-dashboard | cb6fb6e | posthog | 0 events | **32 events** | typed `trackEvent(...[event, props])` is a rest tuple wrapper (2.7.4); 6 dynamic names unchanged |
| midday | 5158731 | `{ "callee": "track", "nameProperty": "event" }` added by hand | 0 events, 80 dynamic | **57 events, 3 dynamic** | `track({ event: LogEvents.X.name })`: nested const objects (2.7.3); with no rule at all (what `init -y` writes) both versions find 0, the call is a function of their own, not a preset |
| papermark | ed19717 | posthog, ga4 | 61 | 61 | identical lists, 1 dynamic name |
| logto | 9a8622f | posthog | 6 | 6 | identical lists |
| dub | 6b463b4 | none detected | 0, 2 dynamic | 0, 2 dynamic | identical; no events found, not investigated why |
| outline | 307b385 | none detected | 0 | 0 | read wrong here at the time: `Analytics.track(event, action)` calls `window.gtag("event", event, ...)`, so the name is the first argument and the `ga4` preset reads it; the real gap was `init`, which did not see gtag.js loaded by a `<script>` tag. Fixed in 2.7.11, see section 12 |

Nothing that resolved on 2.7.2 stopped resolving on 2.7.4. The counts differ from the ones in the upstream notes for papermark (61 here, 66 there) because the config differs (`init -y` against the notes' own config); the 2.7.2 to 2.7.4 comparison is made with the same config on both sides.

Reading the SDK 2.2.0 behaviour that the notes leave open: the anonymous id is shared by all API keys on one site (the cookie is per site); if only localStorage was cleared, the id is restored from the cookie; an invalid hand-given id is sent as no id (the SDK's own id is not substituted).

## 11. CLI 2.7.5 and SDK 2.2.1 (2026-12-02): the three silent gaps found here were fixed the same day

Upstream's notes were checked, not taken on trust: the versions on npm, then each claim on this repo's own fixtures (the tests that pinned the gaps failed first, as designed, and were turned into ordinary checks).

- SDK 2.2.1: `anonymousIdFromRequest` reads a bare Next.js `cookies()` store (`get(name)` returning `{ name, value }` or text). A Promise (Next.js 15 and later without `await`) gives `undefined`; the README and JSDoc say to `await`. Invalid values and a throwing store give `undefined`.
- CLI 2.7.5, `withRequest()`: found as a chain, without a user id, in a variable, with a typed `EventraScope`, with `?.` and on a tracker typed `any`; not found on an object of your own; a wrapper inside a function; it silences the `check` tip.
- CLI 2.7.5, array patterns: five shapes (`...[first, ...rest]`, `([event])`, `...[[a]]`, `{ list: [x] }`, an alias through a local `const`) are listed under "Dynamic event names" with cause `pattern` and make `sync --strict` fail; the followed forms stay wrappers.
- Still true, as upstream says: the names behind those patterns are not followed into the callers; the `check` tip wording still says only "identify() or withUser()"; the Next.js `cookies()` test uses a store of the same shape, not a live request scope.

## 12. CLI 2.7.8 to 2.7.11, SDK 2.2.2 to 2.2.5, plugins vue 1.3.7, svelte and astro 1.3.5, angular 1.3.8 (2026-12-10)

All versions were on npm when checked (the notes called several of them unpublished). Tests: `tools/cli-feature-tests/run-2.7.11.mjs` (72), `tools/sdk-feature-tests/run-2.2.5.mjs` (22); every example now shows the new forms (see the root README).

What holds:

- Casts (2.7.10): `as`, `<T>`, `!`, `satisfies`, parentheses and a double cast on a hook result; a wrapper written as `((name) => ...) as Fn` (also a class field and an object member) is registered under its name; a cast of a number is not an event.
- Tracking functions handed on (2.7.10): a plain argument, `{ capture }`, `{ capture: send }`, `options.capture(...)`, a callback called with the tracker, a second function, a parameter typed `any`, a name passed along; an unknown name is reported once at the call in the caller's file, not inside the helper; a cycle ends; a function that is not a tracker gives nothing.
- Hook result members (2.7.11): `analytics.trackEvent("x")` with `useAnalytics(): Analytics`, inline, destructured, through one and two hooks that return another hook's result, behind a cast; a member that sends nothing is not an event.
- `init` and gtag.js by script tag (2.7.11): found in `index.html` and in a component that sets the URL from code, the file is named; not in tests, `dist`, `node_modules`, or a file over 500,000 bytes (exactly 500,000 is read); no second `ga4` when package.json already has one. `examples/analytics/ga4-script-tag` shows it.
- `eventra.json` without `apiKey` / `endpoint` (2.7.8): `init --yes` writes neither, `sync` drops empty ones from an old file, a real inline key is kept and warned about, a set endpoint is kept.
- Terminal output (2.7.9): a name in `eventra.json` with a bidi override or an escape sequence is printed escaped by `check`; so is a `sync.include` pattern in "No file matched"; `init` asks for the key with a masked prompt.
- Plugins: only `@eventra_dev/cli-plugin-angular`, `-astro`, `-svelte` and `-vue` are loaded now (a fixed list); any other `@eventra_dev/cli-plugin-*` name is skipped with a warning and the scan goes on (the old suite expected an install hint for such a name and was updated). vue 1.3.5 (not in the notes): `<script src>` / `<template src>` is read only inside the project or the component's folder, as a regular file up to 5 MB; an absolute path outside, a link to a file outside, `/dev/zero` and `/etc/passwd` are reported as "not found" and the rest of the file is still read.
- SDK 2.2.3: 12 live instances add one `SIGINT`, one `SIGTERM` and one `beforeExit` listener in total and none stay after the last `destroy()`; no `MaxListenersExceededWarning`; on `SIGTERM` both instances of a process flush (with a slow server) before the signal is re-raised; `exitOnSignal: false` on one of them keeps the process alive; `beforeExit` sends both; "multiple SDK instances detected" is printed once per crowd. A Promise given to `anonymousIdFromRequest()` (Next.js 15 `cookies()` not awaited) gives `undefined` and warns once per process. README 2.2.4: `maxRetries` 25 falls back to 3 with a warning, 20 is kept, 0 makes one attempt.
- Real repositories, published CLIs side by side (`init --yes`, then `sync`): saleor-dashboard 70ce24d 43 to 46 (2.7.10 to 2.7.11, the three `analytics.trackEvent` names), outline 5666e92 0 to 2 (`perform_action`, `webmcp`), langfuse ae42604 349 to 404 (2.7.9 to 2.7.10, nothing lost), formbricks 0e0c311 (head on 2026-12-09) 61 to 65. All as the notes say. The one new langfuse dynamic name is printed at the caller (`AnnotationForm.tsx:158`), the notes name the template's own line (`annotationAnalytics.ts:231`).

What is not covered or is wrong:

| Item | Status | Where |
|---|---|---|
| README: "a gtag.js snippet with no package is not seen" next to the new script-tag text | contradicts 2.7.11 ([FINDINGS #19](./FINDINGS.md)) | section 4 of `run-2.7.11.mjs` |
| "handed on up to four times" | the first hand-over is not counted: 5 functions are followed, a 6th is dropped without a note ([FINDINGS #20](./FINDINGS.md)); fixed in 2.7.12, see section 13 | section 2 |
| README config sample with empty `apiKey` / `endpoint` | outdated since 2.7.8 ([FINDINGS #21](./FINDINGS.md)) | section 5 |
| Angular: `attr.event="{{ x }}"` in a template | every component input of that template is lost, no message; the dynamic line loses a brace ([FINDINGS #22](./FINDINGS.md)) | `examples/frontend/angular` README |
| Nuxt components used without `import` | a prop of any name inside is not followed (documented upstream as unsupported); the Nuxt example imports the component | `examples/frontend/nuxt` |
| Segment, Amplitude, PostHog loaded by a script tag | not looked for by `init` (upstream follow-up) | - |
| A tracker given to a function the CLI cannot resolve | not followed, nothing printed (upstream follow-up) | - |
| Svelte `$props()` | not tried: the example is Svelte 4 (`export let` is used) | - |
| The "not installed" message for an official plugin | not reproducible here: the four plugins are installed in this workspace and are resolved from the CLI's folder | `run-2.6.5-core.mjs` |
| Dashboard, ingest-api, rollup, Node 24 images | server side, nothing to test from here | - |

## 13. CLI 2.7.12, SDK 2.3.0, plugins vue 1.3.8, svelte and astro 1.3.6, angular 1.3.9 (2026-12-10, later the same day)

The release note covered the CLI only; the SDK and the four plugins were published the same hour with no note, so their tarballs were compared with the previous versions and every change in their READMEs and types was tested. Tests: `tools/cli-feature-tests/run-2.7.12.mjs` (104 checks, 7 of them known gaps that fail when fixed upstream), `tools/sdk-feature-tests/run-2.3.0.mjs` (26). Every example shows the new forms (see the root README); new example `examples/analytics/openpanel`.

What holds:

- Array patterns (CLI): `function f([event])`, `{ list: [event] }`, `args[0]` and `args[1]` of `...args`, an alias through a `const` are read at each call; an array the scan cannot see is listed at that call. Only a `...rest` nested inside a rest tuple (`...[first, ...rest]`) stays a `pattern` line. Four old pinned gaps of `run-2.7.4.mjs` section 4 closed.
- Namespaces (CLI): a string constant in a namespace, a nested namespace, an enum inside one, `import * as Events`; an unknown one gives its real cause (`env`, `call`, `template`).
- Handed-on trackers (CLI): through a variable typed `any` and a cast callee; five functions deep; a sixth is listed at the outer call with the cause `depth`, which fails `--strict` (a non-empty `dynamicEvents` lets it pass, as documented). Four old pinned gaps of `run.mjs` (a cast or `!` wrapper reference at its call) closed.
- `init` by script tag (CLI): gtag.js, Segment, Amplitude (`libs/` and `script/`), PostHog and OpenPanel snippets offer their preset and name the file; a self-hosted copy, an npm import alone and a snippet in a test file do not.
- Not in the note (CLI): the `openpanel` preset (`useOpenPanel()` also renamed, an `@openpanel/*` client, `window.op("track", ...)` but not `init`/`identify`, `data-track` in JSX and in a spread written in place, `@openpanel/*` packages in `init`); `{ "attribute": "..." }` rules; a dotted `nameProperty` (`track.event`) with a literal, a constant and `{ track }` as a parameter; invalid rules skipped with a warning.
- Not in the note (plugins): `data-track` with the preset and attribute rules, literal and bound, in Vue, Svelte, Astro and Angular templates; nothing without the preset or rule. vue 1.3.8: Nuxt components with no import (PascalCase from folders, a repeated prefix written once, `index.vue`, kebab-case, `Lazy`, `components/` and `app/components/`), none outside a Nuxt project or for an HTML tag. angular 1.3.9: `attr.event="{{ name }}"` and `"checkout-{{ step }}"` are read and the child inputs beside them are kept ([FINDINGS #22](./FINDINGS.md) fixed).
- SDK 2.3.0 (no note): `enabled: false` sends, stores and prints nothing, adds no exit listener, needs no key, every method is safe and `flush()` gives `{ delivered: 0, pending: 0 }`; with `enabled` on, a missing key still throws; `defaultProperties` and `setDefaultProperties()` (copy kept, the event's own property wins, `{}` clears, invalid ones warn and keep the previous); `flush()` resolves `{ delivered, pending }` and does not reject when the API is down; a full queue drops new events into `onEventsDropped`; on edge the timer starts with the first event; on Lambda a send starts on `track()`; `Eventra<AppEvent>` rejects other names in `tsc`, and the CLI finds the calls of a typed tracker.
- README items of [FINDINGS #19 to #21](./FINDINGS.md) are fixed.

What is not covered or is wrong:

| Item | Status | Where |
|---|---|---|
| A `const` object through a namespace or `import * as` (`Events.OBJ.k`, `Ev.OBJ.k`) | not read, listed as `variable`; the same object imported by name is read ([FINDINGS #23](./FINDINGS.md)) | `run-2.7.12.mjs` section 2 |
| Two Vue or Svelte components with no `import` and a variable of the same name | the second one's bound `event` / `data-track` takes the first file's value; its own name is lost, no message ([FINDINGS #24](./FINDINGS.md)); already so in vue 1.3.7 | section 7, example READMEs |
| Dotted `nameProperty` with the name from a parameter one level down (`{ track: { event: ev } }`) | the caller's name is lost, the function is not a wrapper, no message ([FINDINGS #25](./FINDINGS.md)) | section 6 |
| Shorthand `{ event }` / `{ track }` in a `sinks` rule call inside a wrapper | the caller's name is found, but the line is also listed as a dynamic name, so `--strict` fails ([FINDINGS #26](./FINDINGS.md)); already so in 2.7.11 | section 6 |
| Angular pipe in an interpolated `event` | reported as dynamic, printed as `event="(undefined as any)"`, not the expression written | section 9 |
| `.html` files | not scanned without the Angular plugin, nothing printed: a `data-analytics` attribute in the vanilla example's `index.html` is not read (the attribute rule names JSX and plugin templates only). With the Angular plugin, since 1.3.10 an `.html` no component uses gives no events and a note (section 14) | `examples/frontend/vanilla` |
| `dynamicEvents` | once not empty, `check --strict` ignores every dynamic name (documented). The examples of 1.7.0 do not declare one; the examples added in 1.8.0 that send `event="..."` attributes through one click listener list exactly those attribute names, a complete list, so `check --strict` passes and, since 2.8.0, `send` marks the snapshot complete | example READMEs |
| Nuxt `components: [{ path, prefix }]` in `nuxt.config` | not read (documented) | section 8 |
| SDK `shutdown()` | sets one 10 s budget timeout of its own (unref'd, cleared at once), also with `enabled: false`; harmless | `run-2.3.0.mjs` E3b |
| OpenPanel delivery | the mock server has no OpenPanel route; the example shows what the CLI reads, not a live send | `examples/analytics/openpanel` |

## 14. CLI 2.8.0, SDK 2.3.1, angular 1.3.10 (published 2026-12-11, checked 2026-12-14)

No release note; the tarballs were compared with 2.7.12 / 2.3.0 / 1.3.9 and each change was tested. Tests: `tools/cli-feature-tests/run-2.8.0.mjs` (23 checks), `tools/sdk-feature-tests/browser-run-2.3.1.mjs` (14, Chromium). Two older checks that pinned the 2.7.12 name rule were rewritten for 2.8.0 (`run.mjs` section 8, `run-2.6.8.mjs` section 6).

What holds:

- Names (CLI): the SDK's rule, see section 1. Emoji, `! ? %`, a tab and other scripts are kept; NUL is removed; the name is trimmed; the 64 cut never splits an emoji; a blank name is listed and fails `--strict`.
- `send` (CLI): `complete` is `true` only when `check --strict` would pass and `eventra.json` is up to date. When it is not, `send` prints why in one line (`dynamic`, `eventra.json is out of date`, ...). A non-empty `dynamicEvents` makes a scan with dynamic names complete. The `branch` field is unchanged.
- `send` (CLI): an empty `events` list goes out only as a complete snapshot ("Sending an empty snapshot: the code has no events left"), so the server can mark the old names removed; an empty list that is a missing `sync` is still refused.
- Node (CLI): `engines` is `>=20.19.0`; the README calls Node 18 and 20 past end of life and recommends 22 or 24.
- SDK 2.3.1: a site that turns `persistQueue`, `anonymousId` or `anonymousIdCookie` off (for example when consent is withdrawn) also cleans up what an earlier visit stored: `persistQueue: false` removes the stored user, the anonymous id and the `eventra_aid` cookie; `anonymousId: false` removes the id and the cookie and keeps the user; `anonymousIdCookie: false` removes the cookie and does not read it, the id stays in localStorage. With the defaults nothing is removed.
- angular 1.3.10: an `.html` file that no component uses (no same-named `.ts`, no `templateUrl` in its folder naming it) gives no events, and a note counts its event attributes; a template named by `templateUrl` in the same folder is read as before.

Open findings 23 to 26 are unchanged on 2.8.0 (their known-gap checks in `run-2.7.12.mjs` still hold).

## 6. Not tested here

- Windows and macOS (suites ran on Linux; CI uses Node 20, which needs 20.19 or later for cli 2.8.0).
- Projects larger than the synthetic 3,000-file shapes of the 2.4/2.5 stress test; the earlier 41 s / ~3 GB report was not reproducible. Upstream says several thousand files take tens of seconds and a few GB.
- Monorepos with several `eventra.json` roots (`examples/tooling/monorepo` has one at its root).
- `<script define:vars>` and `{...obj}` spreads in Svelte/Astro, `v-bind="obj"` in Vue (changelog only).
