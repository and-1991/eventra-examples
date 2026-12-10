// Live checks for eventra-cli 2.7.12 and the plugins published with it (vue 1.3.8, svelte 1.3.6, astro 1.3.6,
// angular 1.3.9). The release note lists six items; the README and the tarballs show more, so those are checked too.
//   1  array patterns: function f([event]), args[0] / args[1] of ...rest, an array the scan cannot see reported at the call
//   2  namespace constants: plain, nested namespace, enum inside one, import * as; the real cause of an unknown one
//   3  a tracker handed on through a variable typed any or a cast callee; a chain past five functions reported (depth)
//   4  init finds Segment, Amplitude, PostHog and OpenPanel loaded by a <script> tag (not a self-hosted copy)
//   5  (not in the note) openpanel preset: useOpenPanel(), renamed, a client, window.op("track"), data-track in JSX,
//      @openpanel/* packages in init
//   6  (not in the note) sinks { "attribute": ... } rules and a dotted nameProperty ("track.event")
//   7  (not in the note) the plugins read data-track and attribute rules in Vue, Svelte, Astro and Angular templates
//   8  (not in the note) vue 1.3.8: Nuxt components used with no import are matched to their file
//   9  (not in the note) angular 1.3.9: attr.event="{{ x }}" is read and no longer drops the template's child inputs
//      (FINDINGS #22)
//  10  README items from FINDINGS #19 to #21
//  11  SDK 2.3.0 README: the CLI finds the calls of a typed tracker (new Eventra<AppEvent>)
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(HERE, "..", "..");
const EVENTRA_BIN = path.join(ROOT, "node_modules", ".bin", "eventra");
const CONFIG_DIR = fs.mkdtempSync(path.join(os.tmpdir(), "eventra-config-2712-"));
process.env.EVENTRA_CONFIG_DIR = CONFIG_DIR;

let pass = 0;
let fail = 0;
const failures = [];
// Checked and still open: each one is asserted the way it should work, so a fix upstream turns it into a FAIL
// that asks for the entry to be removed.
const KNOWN_GAPS = [
  /^ns\.object-in-namespace/, // FINDINGS #23
  /^ns\.object-through-import-star/, // FINDINGS #23
  /^tpl\..*-bound-with-no-import$/, // FINDINGS #24
  /^rules\.dotted-name-from-a-parameter/, // FINDINGS #25
  /^rules\.shorthand-property-not-reported-as-dynamic/, // FINDINGS #26
];
const assert = (name, cond, reason) => {
  if (KNOWN_GAPS.some((re) => re.test(name))) {
    if (cond) {
      fail++;
      failures.push({ name, reason: "known gap closed upstream: remove it from KNOWN_GAPS and document it" });
      console.log(`FAIL ${name} [known gap closed upstream]`);
    } else {
      pass++;
      console.log(`GAP  ${name}`);
    }
    return;
  }
  if (cond) {
    pass++;
    console.log(`PASS ${name}`);
  } else {
    fail++;
    failures.push({ name, reason });
    console.log(`FAIL ${name} (${String(reason ?? "assertion failed").slice(0, 600)})`);
  }
};
const info = (n, t) => console.log(`INFO ${n}: ${t}`);

const dirs = [];
function project(files, { include = "src/**/*.{ts,tsx}", plugins = [], extra = {}, config } = {}) {
  const dir = fs.mkdtempSync(path.join(HERE, ".tmp-2712-"));
  dirs.push(dir);
  if (config !== null) {
    fs.writeFileSync(
      path.join(dir, "eventra.json"),
      JSON.stringify(config ?? { events: [], functionWrappers: [], plugins, sync: { include: [include], exclude: ["node_modules"] }, ...extra }, null, 2)
    );
  }
  for (const [rel, text] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
    fs.writeFileSync(path.join(dir, rel), text);
  }
  return dir;
}
const readConfig = (dir) => JSON.parse(fs.readFileSync(path.join(dir, "eventra.json"), "utf8"));
const events = (dir) => readConfig(dir).events;
function run(args, cwd, env = {}, timeout = 120_000) {
  const r = spawnSync(EVENTRA_BIN, args, { cwd, env: { ...process.env, FORCE_COLOR: "0", EVENTRA_API_KEY: "k", ...env }, encoding: "utf8", timeout, input: "" });
  return { code: r.status ?? 124, all: (r.stdout ?? "") + (r.stderr ?? "") };
}
const SDK = 'import { Eventra } from "@eventra_dev/eventra-sdk";\nexport const t = new Eventra({ apiKey: "x" });\n';
const TRACKER = { "src/tracker.ts": SDK };
const dynamicLines = (all) => [...all.matchAll(/^~ (\S+?):(\d+) .*\[(\w+): /gm)].map((m) => ({ at: `${m[1]}:${m[2]}`, cause: m[3] }));
const PLUGINS = ["@eventra_dev/cli-plugin-vue", "@eventra_dev/cli-plugin-svelte", "@eventra_dev/cli-plugin-astro"];

// ---------------------------------------------------------------------------
// 1. array patterns
// ---------------------------------------------------------------------------
{
  const dir = project({
    "src/a.ts":
      SDK +
      "export function first([event]: [string]) { t.track(event); }\n" +
      'first(["arr_param"]);\n' +
      "export function nested({ list: [event] }: { list: string[] }) { t.track(event); }\n" +
      'nested({ list: ["arr_nested"] });\n' +
      "export function byIndex(...args: string[]) { t.track(args[0]); }\n" +
      'byIndex("args_zero", "ignored");\n' +
      "export function second(...args: string[]) { t.track(args[1]); }\n" +
      'second("x", "args_one");\n' +
      "export function tuple(...[a, b]: [string, string]) { t.track(b); }\n" +
      'tuple("x", "rest_tuple_second");\n' +
      "declare const unknownList: string[];\n" +
      "first(unknownList as [string]);\n",
  });
  const r = run(["sync"], dir);
  const ev = events(dir);
  for (const n of ["arr_param", "arr_nested", "args_zero", "args_one", "rest_tuple_second"]) assert(`array.${n}`, ev.includes(n), `${JSON.stringify(ev)} | ${r.all}`);
  assert("array.no-wrong-element", !ev.includes("ignored") && !ev.includes("x"), JSON.stringify(ev));
  const dyn = dynamicLines(r.all);
  assert("array.unknown-array-reported-at-the-call", dyn.some((d) => d.at === "src/a.ts:14"), r.all);
}

// ---------------------------------------------------------------------------
// 2. namespace constants
// ---------------------------------------------------------------------------
{
  const dir = project({
    "src/events.ts": 'export const STAR = "ns_import_star";\nexport const OBJ = { k: "ns_star_object" };\nexport const NAMED = { k: "named_import_object" };\n',
    "src/a.ts":
      SDK +
      'import * as Ev from "./events";\nimport { NAMED } from "./events";\n' +
      "namespace Events {\n" +
      '  export const LOGIN = "ns_plain";\n' +
      '  export namespace Inner { export const X = "ns_nested"; }\n' +
      '  export enum Kind { A = "ns_enum" }\n' +
      '  export const OBJ = { k: "ns_object_member" };\n' +
      "  export const FROM_ENV = process.env.EVENT_NAME!;\n" +
      "  export const FROM_CALL = String(Date.now());\n" +
      "  export const FROM_TEMPLATE = `x_${Date.now()}`;\n" +
      "}\n" +
      "t.track(Events.LOGIN);\nt.track(Events.Inner.X);\nt.track(Events.Kind.A);\nt.track(Ev.STAR);\nt.track(NAMED.k);\n" +
      "t.track(Events.FROM_ENV);\nt.track(Events.FROM_CALL);\nt.track(Events.FROM_TEMPLATE);\n" +
      "t.track(Events.OBJ.k);\nt.track(Ev.OBJ.k);\n",
  });
  const r = run(["sync"], dir);
  const ev = events(dir);
  for (const n of ["ns_plain", "ns_nested", "ns_enum", "ns_import_star", "named_import_object"]) assert(`ns.${n}`, ev.includes(n), `${JSON.stringify(ev)} | ${r.all}`);
  const dyn = dynamicLines(r.all);
  const causeAt = (line) => dyn.find((d) => d.at === `src/a.ts:${line}`)?.cause;
  assert("ns.cause-env", causeAt(19) === "env", r.all);
  assert("ns.cause-call", causeAt(20) === "call", r.all);
  assert("ns.cause-template", causeAt(21) === "template", r.all);
  // A const object reached through a namespace or `import * as`: the same object imported by name resolves.
  assert("ns.object-in-namespace (Events.OBJ.k)", ev.includes("ns_object_member"), `${JSON.stringify(ev)} | cause ${causeAt(22)}`);
  assert("ns.object-through-import-star (Ev.OBJ.k)", ev.includes("ns_star_object"), `${JSON.stringify(ev)} | cause ${causeAt(23)}`);
  assert("ns.unread-object-is-still-reported", causeAt(22) && causeAt(23), r.all);
}

// ---------------------------------------------------------------------------
// 3. any, cast callee, depth
// ---------------------------------------------------------------------------
{
  const dir = project({
    "src/a.ts":
      SDK +
      "const capture = (n: string) => t.track(n);\n" +
      'export function viaAny(c: (n: string) => void) { c("pf_through_any"); }\n' +
      'export function viaCast(c: (n: string) => void) { c("pf_cast_callee"); }\n' +
      "const f: any = viaAny;\nf(capture);\n" +
      "(viaCast as unknown as (x: unknown) => void)(capture);\n",
  });
  const r = run(["sync"], dir);
  const ev = events(dir);
  assert("pf.through-a-variable-typed-any", ev.includes("pf_through_any"), `${JSON.stringify(ev)} | ${r.all}`);
  assert("pf.through-a-cast-callee", ev.includes("pf_cast_callee"), `${JSON.stringify(ev)} | ${r.all}`);
  const chain = (n, name) => {
    let s = SDK + "const capture = (n: string) => t.track(n);\n";
    for (let i = n; i >= 1; i--) s += i === n ? `export function f${i}(c: (n: string) => void) { c("${name}"); }\n` : `export function f${i}(c: (n: string) => void) { f${i + 1}(c); }\n`;
    return s + "f1(capture);\n";
  };
  const five = project({ "src/a.ts": chain(5, "depth_five") });
  const r5 = run(["sync"], five);
  assert("depth.five-functions-followed", events(five).includes("depth_five") && !/\[depth:/.test(r5.all), r5.all);
  const six = project({ "src/a.ts": chain(6, "depth_six") });
  const r6 = run(["sync"], six);
  const d6 = dynamicLines(r6.all);
  assert("depth.six-functions-not-followed", !events(six).includes("depth_six"), JSON.stringify(events(six)));
  assert("depth.six-functions-reported-at-the-outer-call-with-cause-depth", d6.some((d) => d.at === "src/a.ts:10" && d.cause === "depth"), r6.all);
  assert("depth.message-names-the-limit", /more functions than this scan follows \(5\)/.test(r6.all), r6.all);
  const strict = run(["check", "--strict"], six);
  assert("depth.counts-for-strict", strict.code !== 0 && /\[depth:/.test(strict.all), `exit ${strict.code} | ${strict.all}`);
  const declared = project({ "src/a.ts": chain(6, "depth_six") }, { extra: { dynamicEvents: ["depth_six"] } });
  run(["sync"], declared);
  const ds = run(["check", "--strict"], declared);
  assert("depth.dynamicEvents-list-lets-strict-pass", ds.code === 0 || !/not clean/.test(ds.all), `exit ${ds.code} | ${ds.all}`);
}

// ---------------------------------------------------------------------------
// 4. init: analytics loaded by a <script> tag
// ---------------------------------------------------------------------------
{
  const SNIPPETS = [
    ["segment", "segment", '<script>!function(){var analytics=window.analytics=window.analytics||[];analytics.load=function(k){var t=document.createElement("script");t.src="https://cdn.segment.com/analytics.js/v1/"+k+"/analytics.min.js"}}();</script>'],
    ["amplitude-libs", "amplitude", '<script src="https://cdn.amplitude.com/libs/analytics-browser-2.11.1-min.js.gz"></script>'],
    ["amplitude-script", "amplitude", '<script src="https://cdn.amplitude.com/script/abc123.js"></script>'],
    ["posthog", "posthog", '<script>!function(t,e){var o;(o=t.createElement("script")).src="https://us-assets.i.posthog.com/static/array.js"}(document,window.posthog||[]);posthog.init("phc_x")</script>'],
    ["openpanel", "openpanel", '<script src="https://openpanel.dev/op1.js" defer async></script>'],
    ["gtag", "ga4", '<script async src="https://www.googletagmanager.com/gtag/js?id=G-1"></script>'],
  ];
  for (const [label, preset, html] of SNIPPETS) {
    const dir = project({ "package.json": '{"name":"x","version":"1.0.0"}', "index.html": `<html><head>${html}</head></html>` }, { config: null });
    const r = run(["init", "--yes"], dir, { EVENTRA_API_KEY: "" });
    const sinks = readConfig(dir).sinks ?? [];
    assert(`init.script-tag-${label}-offers-${preset}`, sinks.some((s) => s.preset === preset) && sinks.length === 1, `${JSON.stringify(sinks)} | ${r.all}`);
    assert(`init.script-tag-${label}-says-so`, new RegExp(`Found analytics loaded by a script tag: ${preset} \\(index\\.html\\)`).test(r.all), r.all);
  }
  const self = project({ "package.json": '{"name":"x","version":"1.0.0"}', "index.html": '<html><head><script src="/vendor/analytics.min.js"></script></head></html>' }, { config: null });
  run(["init", "--yes"], self, { EVENTRA_API_KEY: "" });
  assert("init.self-hosted-copy-not-recognised (documented)", !(readConfig(self).sinks ?? []).length, JSON.stringify(readConfig(self)));
  const npm = project({ "package.json": '{"name":"x","version":"1.0.0"}', "src/a.ts": 'import posthog from "posthog-js";\nposthog.capture("x");\n' }, { config: null });
  run(["init", "--yes"], npm, { EVENTRA_API_KEY: "" });
  assert("init.an-npm-import-alone-is-not-a-script-tag", !(readConfig(npm).sinks ?? []).length, JSON.stringify(readConfig(npm)));
  const inTest = project({ "package.json": '{"name":"x","version":"1.0.0"}', "src/a.test.ts": 'const s = "https://cdn.segment.com/analytics.js/v1/x/analytics.min.js";\n' }, { config: null });
  run(["init", "--yes"], inTest, { EVENTRA_API_KEY: "" });
  assert("init.snippet-in-a-test-file-ignored", !(readConfig(inTest).sinks ?? []).length, JSON.stringify(readConfig(inTest)));
}

// ---------------------------------------------------------------------------
// 5. openpanel preset
// ---------------------------------------------------------------------------
{
  const dir = project(
    {
      "tsconfig.json": '{"compilerOptions":{"jsx":"react-jsx","strict":true}}',
      "src/op.tsx":
        'import { useOpenPanel } from "@openpanel/nextjs";\nimport { OpenPanel } from "@openpanel/sdk";\n' +
        'export function C() { const { track } = useOpenPanel(); const { track: send } = useOpenPanel(); track("op_hook"); send("op_hook_renamed"); return null; }\n' +
        'const op = new OpenPanel({ clientId: "x" });\nop.track("op_client");\n' +
        "declare global { interface Window { op: (...a: unknown[]) => void } }\n" +
        'window.op("track", "op_global");\nwindow.op("init", { clientId: "op_init_not_an_event" });\nwindow.op("identify", "op_identify_not_an_event");\n' +
        'export const B = ({ on }: { on: boolean }) => <><button data-track="op_data_track">x</button><div {...(on ? { "data-track": "op_spread" } : {})} /></>;\n',
    },
    { extra: { sinks: [{ preset: "openpanel" }] } }
  );
  const r = run(["sync"], dir);
  const ev = events(dir);
  for (const n of ["op_hook", "op_hook_renamed", "op_client", "op_global", "op_data_track", "op_spread"]) assert(`openpanel.${n}`, ev.includes(n), `${JSON.stringify(ev)} | ${r.all}`);
  assert("openpanel.init-and-identify-are-not-events", !ev.some((e) => /not_an_event/.test(e)), JSON.stringify(ev));
  const off = project({ "src/op.tsx": fs.readFileSync(path.join(dir, "src/op.tsx"), "utf8"), "tsconfig.json": '{"compilerOptions":{"jsx":"react-jsx"}}' });
  run(["sync"], off);
  assert("openpanel.nothing-without-the-preset", events(off).length === 0, JSON.stringify(events(off)));
  for (const pkg of ["@openpanel/nextjs", "@openpanel/web", "@openpanel/sdk"]) {
    const p = project({ "package.json": JSON.stringify({ name: "x", dependencies: { [pkg]: "1.0.0" } }) }, { config: null });
    run(["init", "--yes"], p, { EVENTRA_API_KEY: "" });
    assert(`openpanel.init-${pkg}-offers-the-preset`, (readConfig(p).sinks ?? []).some((s) => s.preset === "openpanel"), JSON.stringify(readConfig(p)));
  }
}

// ---------------------------------------------------------------------------
// 6. attribute rules and a dotted nameProperty
// ---------------------------------------------------------------------------
{
  const dir = project(
    {
      "tsconfig.json": '{"compilerOptions":{"jsx":"react-jsx","strict":true}}',
      "src/a.tsx": 'export const A = () => <><a data-analytics="attr_rule_jsx">x</a><b data-other="attr_not_configured">y</b></>;\n',
      "src/meta.ts":
        "declare const action: { metadata(m: unknown): unknown };\n" +
        'const TRACK = { event: "meta_const" };\n' +
        'action.metadata({ track: { event: "meta_literal" } });\n' +
        "action.metadata({ track: TRACK });\n" +
        "export function mk(track: { event: string }) { return action.metadata({ track }); }\n" +
        'mk({ event: "meta_track_param" });\n' +
        'action.metadata({ other: { event: "meta_wrong_path" } });\n',
    },
    { extra: { sinks: [{ attribute: "data-analytics" }, { callee: "metadata", nameProperty: "track.event" }] } }
  );
  const r = run(["sync"], dir);
  const ev = events(dir);
  for (const n of ["attr_rule_jsx", "meta_literal", "meta_const", "meta_track_param"]) assert(`rules.${n}`, ev.includes(n), `${JSON.stringify(ev)} | ${r.all}`);
  assert("rules.other-attribute-not-read", !ev.includes("attr_not_configured"), JSON.stringify(ev));
  assert("rules.other-path-not-read", !ev.includes("meta_wrong_path"), JSON.stringify(ev));
  info("rules.output", r.all.replace(/\n/g, " | ").slice(0, 500));
  // A name the callers pass, one level down in the object (`{ track: { event: ev } }`), and a shorthand property.
  const params = project(
    {
      "src/a.ts":
        "declare const action: { metadata(m: unknown): unknown };\n" +
        "declare function trackEvent(m: unknown): void;\n" +
        "export function mk(ev: string) { return action.metadata({ track: { event: ev } }); }\n" +
        'mk("dotted_param");\n' +
        "export function single(event: string) { trackEvent({ event }); }\n" +
        'single("single_shorthand");\n',
    },
    { extra: { sinks: [{ callee: "metadata", nameProperty: "track.event" }, { callee: "trackEvent", nameProperty: "event" }] } }
  );
  const rp = run(["sync"], params);
  const evp = events(params);
  assert("rules.dotted-name-from-a-parameter (mk(\"dotted_param\"))", evp.includes("dotted_param"), `${JSON.stringify(evp)} | ${rp.all}`);
  assert("rules.single-level-shorthand-caller-found", evp.includes("single_shorthand"), JSON.stringify(evp));
  assert("rules.shorthand-property-not-reported-as-dynamic ({ event } in the wrapper)", !/^~ src\/a\.ts:5 trackEvent\(\.\.\.\) \[variable/m.test(rp.all), rp.all);
  const bad = project({ "src/a.ts": SDK + 't.track("anchor");\n' }, { extra: { sinks: [{ attribute: "" }, { callee: "x", nameProperty: "a..b" }, { attribute: 5 }] } });
  const rb = run(["sync"], bad);
  const skipped = (rb.all.match(/skipped/g) ?? []).length;
  assert("rules.invalid-attribute-and-nameProperty-skipped-with-a-warning", skipped >= 3 && events(bad).includes("anchor"), rb.all);
}

// ---------------------------------------------------------------------------
// 7. plugins: data-track and attribute rules in templates
// ---------------------------------------------------------------------------
{
  const IMPORT_VUE = 'import { t } from "./tracker";\n';
  const files = (imp) => ({
    ...TRACKER,
    "src/V.vue": `<script setup lang="ts">\n${imp}const n = "vue_bound_data_track";\n</script>\n<template><button data-track="vue_data_track">x</button><button :data-track="n">y</button><i data-analytics="vue_attr_rule" /></template>\n`,
    "src/S.svelte": `<script lang="ts">\n${imp}const n = "svelte_bound_data_track";\n</script>\n<button data-track="svelte_data_track">x</button><button data-track={n}>y</button><i data-analytics="svelte_attr_rule"></i>\n`,
    "src/P.astro": `---\n${imp}const n = "astro_bound_data_track";\n---\n<button data-track="astro_data_track">x</button><button data-track={n}>y</button><i data-analytics="astro_attr_rule"></i>\n`,
  });
  const cfg = { include: "src/**/*.{ts,vue,svelte,astro}", plugins: PLUGINS, extra: { sinks: [{ preset: "openpanel" }, { attribute: "data-analytics" }] } };
  const dir = project(files(IMPORT_VUE), cfg);
  const r = run(["sync"], dir);
  const ev = events(dir);
  for (const fw of ["vue", "svelte", "astro"]) {
    assert(`tpl.${fw}-data-track-literal`, ev.includes(`${fw}_data_track`), `${JSON.stringify(ev)} | ${r.all}`);
    assert(`tpl.${fw}-data-track-bound`, ev.includes(`${fw}_bound_data_track`), `${JSON.stringify(ev)} | ${r.all}`);
    assert(`tpl.${fw}-attribute-rule`, ev.includes(`${fw}_attr_rule`), `${JSON.stringify(ev)} | ${r.all}`);
  }
  const plain = project(files(IMPORT_VUE), { ...cfg, extra: {} });
  run(["sync"], plain);
  assert("tpl.nothing-without-the-preset-or-rule", events(plain).length === 0, JSON.stringify(events(plain)));
  // The same components with no import in their script. TypeScript then reads each script as a global script, so
  // `const n` in V.vue, S.svelte and P.astro is one name: a bound value of a later component takes the first file's
  // value and its own name is lost with no message (a bound `event` too, already in vue 1.3.7 / svelte 1.3.5).
  // One component alone, or names that differ, are read.
  const noImport = project(
    {
      ...files(""),
      "src/E.vue": '<script setup lang="ts">\nconst e = "vue_bound_event_no_import";\n</script>\n<template><button :event="e">x</button></template>\n',
      "src/E.svelte": '<script lang="ts">\nconst e = "svelte_bound_event_no_import";\n</script>\n<button event={e}>x</button>\n',
    },
    cfg
  );
  const rn = run(["sync"], noImport);
  const evn = events(noImport);
  assert("tpl.vue-literal-with-no-import", evn.includes("vue_data_track"), JSON.stringify(evn));
  assert("tpl.no-message-about-the-lost-bound-values", !/Dynamic event names/.test(rn.all), rn.all);
  assert("tpl.astro-bound-control-with-no-import", evn.includes("astro_bound_data_track"), JSON.stringify(evn));
  // A Svelte file holding only a bound `event` is read; a Vue one is not.
  assert("tpl.svelte-event-alone-with-no-import-read", evn.includes("svelte_bound_event_no_import"), JSON.stringify(evn));
  for (const [fw, name] of [["vue", "vue_bound_data_track"], ["svelte", "svelte_bound_data_track"], ["vue-event", "vue_bound_event_no_import"]]) {
    assert(`tpl.${fw}-bound-with-no-import`, evn.includes(name), `${JSON.stringify(evn)} | ${rn.all}`);
  }

  const ng = project(
    {
      ...TRACKER,
      "src/app/x.component.ts":
        'import { Component } from "@angular/core";\n' +
        "@Component({ selector: \"app-x\", template: '<button data-track=\"ng_data_track\">a</button><button [attr.data-track]=\"n\">b</button><i data-analytics=\"ng_attr_rule\"></i>' })\n" +
        'export class XComponent { n = "ng_bound_data_track"; }\n',
    },
    { include: "src/**/*.ts", plugins: ["@eventra_dev/cli-plugin-angular"], extra: { sinks: [{ preset: "openpanel" }, { attribute: "data-analytics" }] } }
  );
  const rg = run(["sync"], ng);
  for (const n of ["ng_data_track", "ng_bound_data_track", "ng_attr_rule"]) assert(`tpl.angular-${n}`, events(ng).includes(n), `${JSON.stringify(events(ng))} | ${rg.all}`);
}

// ---------------------------------------------------------------------------
// 8. vue: Nuxt components used with no import
// ---------------------------------------------------------------------------
{
  const comp = (rel, prop) => `<script setup lang="ts">\nimport { t } from "${rel}";\nconst props = defineProps<{ ${prop}: string }>();\n</script>\n<template><button @click="t.track(props.${prop})">x</button></template>\n`;
  const base = {
    "nuxt.config.ts": "export default defineNuxtConfig({});\n",
    "utils/tracker.ts": SDK,
    "components/base/Button.vue": comp("../../utils/tracker", "analyticsName"),
    "components/base/BaseCard.vue": comp("../../utils/tracker", "name"),
    "components/Panel/index.vue": comp("../../utils/tracker", "name"),
    "app/components/Widget.vue": comp("../../utils/tracker", "name"),
  };
  const dir = project(
    {
      ...base,
      "pages/index.vue":
        "<template>\n" +
        '<BaseButton analytics-name="nuxt_pascal" />\n<base-button analytics-name="nuxt_kebab" />\n<LazyBaseButton analytics-name="nuxt_lazy" />\n' +
        '<BaseCard name="nuxt_repeated_prefix" />\n<Panel name="nuxt_index_vue" />\n<Widget name="nuxt_app_components" />\n<button name="nuxt_html_tag" />\n' +
        "</template>\n",
    },
    { include: "**/*.{ts,vue}", plugins: ["@eventra_dev/cli-plugin-vue"] }
  );
  const r = run(["sync"], dir);
  const ev = events(dir);
  for (const n of ["nuxt_pascal", "nuxt_kebab", "nuxt_lazy", "nuxt_repeated_prefix", "nuxt_index_vue", "nuxt_app_components"]) assert(`nuxt.${n}`, ev.includes(n), `${JSON.stringify(ev)} | ${r.all}`);
  assert("nuxt.html-tag-not-matched", !ev.includes("nuxt_html_tag"), JSON.stringify(ev));
  const { "nuxt.config.ts": _, ...noConfig } = base;
  const plainVue = project({ ...noConfig, "pages/index.vue": '<template>\n<BaseButton analytics-name="vue_no_nuxt_config" />\n</template>\n' }, { include: "**/*.{ts,vue}", plugins: ["@eventra_dev/cli-plugin-vue"] });
  run(["sync"], plainVue);
  assert("nuxt.nothing-outside-a-nuxt-project", !events(plainVue).includes("vue_no_nuxt_config"), JSON.stringify(events(plainVue)));
  const prefixed = project(
    { ...base, "nuxt.config.ts": 'export default defineNuxtConfig({ components: [{ path: "~/ui", prefix: "Ui" }] });\n', "ui/Thing.vue": comp("../utils/tracker", "name"), "pages/index.vue": '<template>\n<UiThing name="nuxt_config_prefix" />\n</template>\n' },
    { include: "**/*.{ts,vue}", plugins: ["@eventra_dev/cli-plugin-vue"] }
  );
  const rp = run(["sync"], prefixed);
  info("nuxt.config-prefix (documented as not read)", `${JSON.stringify(events(prefixed))} | ${rp.all.replace(/\n/g, " | ").slice(0, 300)}`);
}

// ---------------------------------------------------------------------------
// 9. angular: interpolated attr.event and child inputs (FINDINGS #22)
// ---------------------------------------------------------------------------
{
  const dir = project(
    {
      ...TRACKER,
      "src/app/button.component.ts":
        'import { Component, Input } from "@angular/core";\nimport { t } from "../tracker";\n' +
        "@Component({ selector: \"app-button\", template: \"<button (click)='go()'>x</button>\" })\n" +
        'export class ButtonComponent { @Input() analyticsName = ""; go() { t.track(this.analyticsName); } }\n',
      "src/app/app.component.ts":
        'import { Component } from "@angular/core";\n@Component({ selector: "app-root", templateUrl: "./app.component.html" })\n' +
        'export class AppComponent { name = "ng_interp_field"; step = "two"; other = "x"; cond = true; }\n',
      "src/app/app.component.html":
        '<app-button analyticsName="ng_child_input"></app-button>\n<button attr.event="{{ name }}">t</button>\n<button attr.event="checkout-{{ step }}">t</button>\n' +
        "<button attr.event=\"{{ other | uppercase }}\">t</button>\n<button [attr.event]=\"cond ? 'ng_cond_a' : name\">t</button>\n<app-button analyticsName=\"ng_child_second\"></app-button>\n",
    },
    { include: "src/**/*.ts", plugins: ["@eventra_dev/cli-plugin-angular"] }
  );
  const r = run(["sync"], dir);
  const ev = events(dir);
  assert("ng.child-inputs-kept-next-to-an-interpolated-attr (FINDINGS #22 fixed)", ev.includes("ng_child_input") && ev.includes("ng_child_second"), `${JSON.stringify(ev)} | ${r.all}`);
  assert("ng.interpolated-field", ev.includes("ng_interp_field"), JSON.stringify(ev));
  assert("ng.interpolated-template-string", ev.includes("checkout-two"), JSON.stringify(ev));
  assert("ng.conditional-with-a-bare-name", ev.includes("ng_cond_a"), JSON.stringify(ev));
  assert("ng.pipe-reported-as-dynamic", /^~ template of src\/app\/app\.component\.html: .*\[variable: /m.test(r.all), r.all);
  assert("ng.no-lost-brace-in-output", !/\{\{ name \}"/.test(r.all), r.all);
  info("ng.pipe-line", (r.all.match(/^~ template.*$/m) ?? ["(none)"])[0]);
}

// ---------------------------------------------------------------------------
// 10. README (FINDINGS #19 to #21)
// ---------------------------------------------------------------------------
{
  const readme = fs.readFileSync(path.join(ROOT, "node_modules", "@eventra_dev", "eventra-cli", "README.md"), "utf8");
  assert("readme.19-no-longer-says-a-gtag-script-tag-is-not-seen", !/A tag pasted straight into the HTML/.test(readme), "old sentence still there");
  assert("readme.20-says-five-functions", /up to five functions deep/.test(readme) && !/handed on up to four times/.test(readme), "depth wording");
  assert("readme.21-config-sample-without-empty-apiKey", !/"apiKey": ""/.test(readme), "empty apiKey in sample");
  assert("readme.21-init-yes-writes-no-endpoint", /writes no `apiKey` and no `endpoint`/.test(readme), "init --yes wording");
}

// ---------------------------------------------------------------------------
// 11. a typed tracker (SDK 2.3.0)
// ---------------------------------------------------------------------------
{
  const dir = project({
    "src/tracker.ts":
      'import { Eventra } from "@eventra_dev/eventra-sdk";\n' +
      'export type AppEvent = "typed_checkout" | "typed_scope" | "typed_wrapper";\n' +
      "export const tracker = new Eventra<AppEvent>({ apiKey: \"x\" });\n" +
      "export function send(name: AppEvent) { tracker.track(name); }\n",
    "src/a.ts": 'import { tracker, send } from "./tracker";\ntracker.track("typed_checkout");\ntracker.withUser("u").track("typed_scope");\nsend("typed_wrapper");\n',
  });
  const r = run(["sync"], dir);
  const ev = events(dir);
  for (const n of ["typed_checkout", "typed_scope", "typed_wrapper"]) assert(`typed.${n}`, ev.includes(n), `${JSON.stringify(ev)} | ${r.all}`);
  assert("typed.scan-clean", !/not clean/.test(r.all), r.all);
}

for (const d of dirs) fs.rmSync(d, { recursive: true, force: true });
fs.rmSync(CONFIG_DIR, { recursive: true, force: true });
console.log(`\n=== Summary (2.7.12): ${pass} passed, ${fail} failed ===`);
if (fail) {
  for (const f of failures) console.log(` - ${f.name}: ${f.reason}`);
  process.exit(1);
}
