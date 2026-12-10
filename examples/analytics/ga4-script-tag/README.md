# Eventra + Google Analytics 4 loaded by a script tag (Vite)

![demo](./demo.gif)
<sub>Real session on eventra-cli 2.7.12: `sync` and `check` read events through the analytics `sinks` preset.</sub>

A page that loads Google Analytics with the gtag.js `<script>` tag in `index.html`. There is no analytics package in `package.json`, so before eventra-cli 2.7.11 `eventra init` enabled no preset and `sync` found 0 events. Since 2.7.11 `init` looks for the gtag.js loader URL (`googletagmanager.com/gtag/js`) in source, HTML, Vue, Svelte and Astro files (tests, build folders and files over 500 KB are skipped) and offers the `ga4` preset.

| File | GA4 usage |
|------|-----------|
| `index.html` | `<script async src="https://www.googletagmanager.com/gtag/js?id=G-TEST">` and the inline `gtag()` snippet |
| `src/main.ts` | `gtag("event", ...)` with a literal and a constant, `window.gtag("event", ...)`; `gtag("config", ...)` is not an event |
| `src/release-forms.ts`, `src/names.ts` | the forms read since eventra-cli 2.7.12 (below), through a `gtag` wrapper |
| `src/gtag.d.ts` | types for the global `gtag` defined by the snippet |

```bash
pnpm dev:ga4-script

cd examples/analytics/ga4-script-tag
export EVENTRA_API_KEY=test   # mock key; eventra.json has no apiKey
rm eventra.json && eventra init --yes
# Found analytics loaded by a script tag: ga4 (index.html)
# sinks: ga4
eventra sync              # 7 events
eventra check
```

`eventra init --yes` writes no `endpoint`; the committed `eventra.json` adds `"endpoint": "http://localhost:4000/cli/events"` by hand, like the other examples, so `eventra send` goes to the local mock server.

Since eventra-cli 2.7.12 `init` also recognises the Segment (`cdn.segment.com/analytics.js`), Amplitude (`cdn.amplitude.com/libs/` or `/script/`), PostHog (the host it loads `array.js` from) and OpenPanel (`openpanel.dev/op1.js`) snippets. A self-hosted copy or a proxy URL is not recognised: add the preset to `sinks` yourself.

## Forms read since eventra-cli 2.7.12

`src/release-forms.ts` (the "CLI 2.7.12 forms" button) sends four more events through `gtag("event", ...)`, each in a form eventra-cli 2.7.11 listed as a dynamic name (checked on the same files: causes `pattern`, `expression`, `variable`, `variable`):

| Form | Event |
|------|-------|
| the event name taken out of an array parameter (`function sendFirst([name, params])`), read at each call | `ga4script_array_param_used` |
| an index of a rest parameter (`(...args) => gtag("event", args[0])`) | `ga4script_rest_index_used` |
| a constant inside a namespace (`ScriptEvents.FAQ_OPENED`) | `ga4script_faq_opened` |
| a constant of a module imported as `import * as Names` | `ga4script_contact_opened` |
