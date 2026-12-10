// Live checks for eventra-cli 2.7.8 to 2.7.11 (packages/cli; the plugins only changed docs and devDependencies).
// One section per claim, each with a real assertion; nothing is taken from the release notes on trust.
//   1  2.7.10: a tracking function behind a cast (as, <T>, !, satisfies, parentheses), a wrapper written as a cast
//   2  2.7.10: a tracking function handed to another function (argument, { capture }, { capture: send }, options.capture,
//              callback prop, forwarded name, dynamic name reported at the outer call, depth 4 vs 5, no double report)
//   3  2.7.11: a hook result member with a declared result type, a hook returning another hook's result
//   4  2.7.11: init offers ga4 when gtag.js is loaded by a <script> tag (and not from tests, excluded folders, big files)
//   5  2.7.8:  init writes no apiKey / endpoint, a saved file drops empty ones, a real inline key is kept and warned about
//   6  2.7.9:  names from eventra.json are escaped in check output; init asks for the key hidden
//   7  vue plugin 1.3.5 (not in the notes, found by diffing the tarballs): <script src> / <template src> read only
//      inside the project or the component's folder, regular files up to 5 MB
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const EVENTRA_BIN = path.join(HERE, "..", "..", "node_modules", ".bin", "eventra");
const CONFIG_DIR = fs.mkdtempSync(path.join(os.tmpdir(), "eventra-config-2711-"));
process.env.EVENTRA_CONFIG_DIR = CONFIG_DIR;

let pass = 0;
let fail = 0;
const failures = [];
const KNOWN_GAPS = [];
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
function project(files, { include = "src/**/*.{ts,tsx}", config } = {}) {
  const dir = fs.mkdtempSync(path.join(HERE, ".tmp-2711-"));
  dirs.push(dir);
  if (config !== null) {
    fs.writeFileSync(
      path.join(dir, "eventra.json"),
      JSON.stringify(config ?? { events: [], functionWrappers: [], plugins: [], sync: { include: [include], exclude: ["node_modules"] } }, null, 2)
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
  return { code: r.status ?? 124, all: (r.stdout ?? "") + (r.stderr ?? ""), stdout: r.stdout ?? "", stderr: r.stderr ?? "" };
}
const SDK = 'import { Eventra } from "@eventra_dev/eventra-sdk";\nconst t = new Eventra({ apiKey: "x" });\n';
const dynamicLines = (all) => [...all.matchAll(/^~ (\S+?):(\d+) .*\[(\w+): /gm)].map((m) => `${m[1]}:${m[2]}`);

// A hook that hands back a tracking function, and a hand-written function type for it (as Langfuse does).
const HOOK =
  SDK +
  "export type Capture = (name: string, props?: Record<string, unknown>) => void;\n" +
  "export function useCapture() { return (name: string, props?: Record<string, unknown>) => t.track(name, props); }\n";

// ---------------------------------------------------------------------------
// 1. casts (2.7.10)
// ---------------------------------------------------------------------------
{
  const dir = project({
    "src/hook.ts": HOOK,
    "src/use.ts":
      'import { useCapture, type Capture } from "./hook";\n' +
      'import { Eventra } from "@eventra_dev/eventra-sdk";\nconst ph = new Eventra({ apiKey: "y" });\n' +
      "const a = useCapture() as Capture;\na(\"cast_as\");\n" +
      "const b = <Capture>useCapture();\nb(\"cast_angle\");\n" +
      "const c = useCapture()!;\nc(\"cast_non_null\");\n" +
      "const d = useCapture() satisfies Capture;\nd(\"cast_satisfies\");\n" +
      "const e = (useCapture());\ne(\"cast_parens\");\n" +
      "const f = ((useCapture() as unknown) as Capture);\nf(\"cast_double\");\n" +
      "export const track = ((name: string) => ph.track(name)) as Capture;\ntrack(\"cast_wrapper_arrow\");\n" +
      "class Svc { send = ((name: string) => ph.track(name)) as Capture; run() { this.send(\"cast_class_field\"); } }\nnew Svc().run();\n" +
      "const obj = { go: ((name: string) => ph.track(name)) as Capture };\nobj.go(\"cast_object_member\");\n" +
      "const notCall = 5 as unknown as Capture;\nnotCall(\"cast_of_a_number_is_not_an_event\");\n",
  });
  const r = run(["sync"], dir);
  const ev = events(dir);
  for (const n of ["cast_as", "cast_angle", "cast_non_null", "cast_satisfies", "cast_parens", "cast_double", "cast_wrapper_arrow", "cast_class_field", "cast_object_member"])
    assert(`cast.found.${n}`, ev.includes(n), `${JSON.stringify(ev)} | ${r.all}`);
  assert("cast.a-cast-of-a-non-function-is-not-an-event", !ev.includes("cast_of_a_number_is_not_an_event"), JSON.stringify(ev));
  assert("cast.wrapper-registered-under-its-name", readConfig(dir).functionWrappers.some((w) => w.name === "track"), JSON.stringify(readConfig(dir).functionWrappers));
  assert("cast.check-agrees-with-sync", run(["check"], dir).code === 0, run(["check"], dir).all);
}

// ---------------------------------------------------------------------------
// 2. a tracking function handed to another function (2.7.10)
// ---------------------------------------------------------------------------
{
  const dir = project({
    "src/hook.ts": HOOK,
    "src/helpers.ts":
      'import type { Capture } from "./hook";\n' +
      'export function handleMetric(capture: Capture, size: number) { capture("pf_plain_arg", { size }); }\n' +
      'export async function download({ capture }: { capture: Capture }) { capture("pf_destructured"); }\n' +
      'export function renamed({ capture: send }: { capture: Capture }) { send("pf_renamed"); }\n' +
      'export function viaOptions(options: { capture: Capture }) { options.capture("pf_options_member"); }\n' +
      "export function forward(capture: Capture, name: string) { capture(name); }\n" +
      'export function outer(o: { capture: Capture }) { inner(o.capture, "pf_second_function"); }\n' +
      "function inner(capture: Capture, name: string) { capture(name); }\n" +
      "export function withCallback(cb: (c: Capture) => void, capture: Capture) { cb(capture); }\n" +
      "export function untyped(capture: any) { capture(\"pf_untyped_param\"); }\n" +
      "export function notATracker(fn: (n: string) => void) { fn(\"pf_not_a_tracker\"); }\n",
    "src/use.ts":
      'import { useCapture } from "./hook";\nimport { handleMetric, download, renamed, viaOptions, forward, outer, withCallback, untyped, notATracker } from "./helpers";\n' +
      "const capture = useCapture();\n" +
      "handleMetric(capture, 5);\n" +
      "void download({ capture });\n" +
      "renamed({ capture });\n" +
      "viaOptions({ capture });\n" +
      'forward(capture, "pf_forwarded_name");\n' +
      "outer({ capture });\n" +
      'withCallback((c) => c("pf_callback"), capture);\n' +
      "untyped(capture);\n" +
      'notATracker((n) => console.log(n));\n' +
      "export function dyn(name: string) { forward(capture, name); }\n" +
      "declare const someName: string;\nforward(capture, someName);\n",
  });
  const r = run(["sync"], dir);
  const ev = events(dir);
  for (const n of ["pf_plain_arg", "pf_destructured", "pf_renamed", "pf_options_member", "pf_forwarded_name", "pf_second_function", "pf_callback", "pf_untyped_param"])
    assert(`passed.found.${n}`, ev.includes(n), `${JSON.stringify(ev)} | ${r.all}`);
  assert("passed.a-function-that-is-not-a-tracker-is-not-an-event", !ev.includes("pf_not_a_tracker"), JSON.stringify(ev));
  const dyn = dynamicLines(r.all);
  assert("passed.unknown-name-reported-at-the-outer-call-in-use.ts", dyn.some((l) => /src\/use\.ts:15$/.test(l)), `${JSON.stringify(dyn)} | ${r.all}`);
  assert("passed.unknown-name-not-reported-inside-helpers.ts", !dyn.some((l) => /helpers\.ts/.test(l)), JSON.stringify(dyn));
  assert("passed.each-dynamic-call-reported-once", new Set(dyn).size === dyn.length, JSON.stringify(dyn));
  info("passed.dynamic-lines", JSON.stringify(dyn));
  info("passed.sync-output", r.all.replace(/\n/g, " | ").slice(0, 900));
}

// depth: the first hand-over plus 4 more (5 functions) is followed, a sixth function is not (MAX_PASSED_DEPTH = 4,
// counted from 0 at the first function); nothing is printed about the one not followed (a known follow-up)
{
  const chain = (n, tag) => {
    let s = 'import type { Capture } from "./hook";\n';
    for (let i = 1; i < n; i++) s += `export function ${tag}${i}(c: Capture) { ${tag}${i + 1}(c); }\n`;
    s += `export function ${tag}${n}(c: Capture) { c("depth_${tag}_${n}"); }\n`;
    return s;
  };
  const dir = project({
    "src/hook.ts": HOOK,
    "src/four.ts": chain(5, "f"),
    "src/five.ts": chain(6, "v"),
    "src/use.ts": 'import { useCapture } from "./hook";\nimport { f1 } from "./four";\nimport { v1 } from "./five";\nconst capture = useCapture();\nf1(capture);\nv1(capture);\n',
  });
  const r = run(["sync"], dir);
  const ev = events(dir);
  assert("passed.first-hand-over-plus-4-more-followed (5 functions)", ev.includes("depth_f_5"), `${JSON.stringify(ev)} | ${r.all}`);
  assert("passed.a-sixth-function-is-not-followed", !ev.includes("depth_v_6"), JSON.stringify(ev));
  info("passed.depth-6-output", /depth_v|v6|five\.ts/.test(r.all) ? r.all.replace(/\n/g, " | ").slice(0, 500) : "nothing printed about the sixth function");
}

// a call the types already tie to the wrapper is reported once, and a cycle ends
{
  const dir = project({
    "src/hook.ts": HOOK,
    "src/w.ts":
      'import type { Capture } from "./hook";\n' +
      "export function ping(c: Capture, n: number): void { if (n > 0) pong(c, n - 1); c(\"cycle_name\"); }\n" +
      "export function pong(c: Capture, n: number): void { ping(c, n); }\n",
    "src/use.ts": 'import { useCapture } from "./hook";\nimport { ping } from "./w";\nconst capture = useCapture();\nping(capture, 3);\ncapture("direct_once");\n',
  });
  const r = run(["sync"], dir, {}, 60_000);
  const ev = events(dir);
  assert("passed.cycle-terminates", r.code !== 124, r.all);
  assert("passed.cycle-name-found", ev.includes("cycle_name"), `${JSON.stringify(ev)} | ${r.all}`);
  assert("passed.direct-call-found", ev.includes("direct_once"), JSON.stringify(ev));
  assert("passed.no-dynamic-lines-for-resolved-calls", dynamicLines(r.all).length === 0, r.all);
}

// ---------------------------------------------------------------------------
// 3. hook result member with a declared type (2.7.11, saleor-dashboard)
// ---------------------------------------------------------------------------
{
  const dir = project({
    "src/analytics.ts":
      SDK +
      "export type TrackEvent = (name: string, props?: Record<string, unknown>) => void;\n" +
      "export interface Analytics { trackEvent: TrackEvent; }\n" +
      "export function useAnalytics(): Analytics { return { trackEvent: (name, props) => t.track(name, props) }; }\n" +
      "export function useOuter() { return useAnalytics(); }\n" +
      "export function useOuterTyped(): Analytics { return useOuter(); }\n" +
      "export function useSilent(): { trackEvent: TrackEvent } { return { trackEvent: (_n) => {} }; }\n",
    "src/use.ts":
      'import { useAnalytics, useOuter, useOuterTyped, useSilent } from "./analytics";\n' +
      'const analytics = useAnalytics();\nanalytics.trackEvent("home_onboarding_step_click");\n' +
      'useAnalytics().trackEvent("hook_member_inline");\n' +
      'const { trackEvent } = useAnalytics();\ntrackEvent("hook_member_destructured");\n' +
      'const o = useOuter();\no.trackEvent("hook_outer_dotted");\n' +
      'const { trackEvent: te } = useOuter();\nte("hook_outer_destructured");\n' +
      'useOuterTyped().trackEvent("hook_two_hops");\n' +
      'const cast = useAnalytics() as ReturnType<typeof useAnalytics>;\ncast.trackEvent("hook_member_cast");\n' +
      'useSilent().trackEvent("silent_member_is_not_an_event");\n',
  });
  const r = run(["sync"], dir);
  const ev = events(dir);
  for (const n of ["home_onboarding_step_click", "hook_member_inline", "hook_member_destructured", "hook_outer_dotted", "hook_outer_destructured", "hook_two_hops", "hook_member_cast"])
    assert(`hookmember.found.${n}`, ev.includes(n), `${JSON.stringify(ev)} | ${r.all}`);
  assert("hookmember.a-member-that-sends-nothing-is-not-an-event", !ev.includes("silent_member_is_not_an_event"), JSON.stringify(ev));
}

// ---------------------------------------------------------------------------
// 4. init finds gtag.js loaded by a <script> tag (2.7.11, Outline)
// ---------------------------------------------------------------------------
const GTAG = '<script async src="https://www.googletagmanager.com/gtag/js?id=G-TEST"></script>\n';
const PKG = (deps = {}) => JSON.stringify({ name: "p", version: "1.0.0", dependencies: deps });
{
  const dir = project(
    {
      "package.json": PKG(),
      "index.html": `<!doctype html><html><head>${GTAG}<script>window.dataLayer=[];function gtag(){dataLayer.push(arguments)}</script></head><body></body></html>\n`,
      "src/main.ts": 'declare function gtag(...a: unknown[]): void;\ngtag("event", "signup_click", { plan: "pro" });\ngtag("config", "G-TEST");\n',
    },
    { config: null }
  );
  const r = run(["init", "--yes"], dir);
  const cfg = readConfig(dir);
  assert("scripttag.init-prints-where-it-found-the-loader", /Found analytics loaded by a script tag: ga4 \(index\.html\)/.test(r.all), r.all);
  assert("scripttag.init-enables-ga4", JSON.stringify(cfg.sinks ?? []).includes("ga4"), JSON.stringify(cfg));
  const s = run(["sync"], dir);
  assert("scripttag.sync-then-finds-the-gtag-event", events(dir).includes("signup_click"), `${JSON.stringify(events(dir))} | ${s.all}`);
  assert("scripttag.gtag-config-is-not-an-event", !events(dir).includes("G-TEST"), JSON.stringify(events(dir)));
}
{
  // the URL set from code (Outline sets the script src in a component)
  const dir = project(
    {
      "package.json": PKG(),
      "app/components/Analytics.tsx": 'export function A() { const s = document.createElement("script"); s.src = "https://www.googletagmanager.com/gtag/js?id=x"; return null; }\n',
    },
    { config: null }
  );
  const r = run(["init", "--yes"], dir);
  assert("scripttag.loader-set-from-code", /script tag: ga4 \(app\/components\/Analytics\.tsx\)/.test(r.all) && JSON.stringify(readConfig(dir).sinks ?? []).includes("ga4"), r.all);
}
for (const [label, files] of [
  ["only-in-a-test-file", { "src/a.test.ts": `const x = '${GTAG.trim()}';\n` }],
  ["only-in-an-excluded-build-folder", { "dist/index.html": GTAG }],
  ["only-in-node_modules", { "node_modules/x/index.html": GTAG }],
  ["only-in-a-file-over-500KB", { "public/big.html": GTAG + "<!--" + "x".repeat(510_000) + "-->\n" }],
]) {
  const dir = project({ "package.json": PKG(), "src/main.ts": "export {};\n", ...files }, { config: null });
  const r = run(["init", "--yes"], dir);
  assert(`scripttag.ignored.${label}`, !/script tag/.test(r.all) && !JSON.stringify(readConfig(dir).sinks ?? []).includes("ga4"), r.all);
}
{
  const dir = project({ "package.json": PKG({ "react-ga4": "^2.1.0" }), "index.html": GTAG }, { config: null });
  const r = run(["init", "--yes"], dir);
  const sinks = JSON.stringify(readConfig(dir).sinks ?? []);
  assert("scripttag.no-second-ga4-when-package.json-has-it", !/script tag/.test(r.all) && (sinks.match(/ga4/g) ?? []).length === 1, `${sinks} | ${r.all}`);
}
{
  // the limit is a size, not a line count: exactly at 500,000 bytes is still read
  const pad = 500_000 - Buffer.byteLength(GTAG);
  const dir = project({ "package.json": PKG(), "public/edge.html": GTAG + "x".repeat(pad) }, { config: null });
  const r = run(["init", "--yes"], dir);
  assert("scripttag.file-of-exactly-500000-bytes-is-read", /script tag: ga4/.test(r.all), r.all);
}

// ---------------------------------------------------------------------------
// 5. eventra.json without apiKey and endpoint (2.7.8)
// ---------------------------------------------------------------------------
{
  const dir = project({ "package.json": PKG(), "src/a.ts": SDK + 't.track("x");\n' }, { config: null });
  run(["init", "--yes"], dir);
  const cfg = readConfig(dir);
  assert("config.init-yes-writes-no-apiKey", !("apiKey" in cfg), JSON.stringify(cfg));
  assert("config.init-yes-writes-no-endpoint", !("endpoint" in cfg), JSON.stringify(cfg));
  assert("config.init-yes-always-writes-plugins", Array.isArray(cfg.plugins), JSON.stringify(cfg));
  for (const ex of [".svelte-kit", ".astro", ".angular", "coverage"]) assert(`config.init-exclude-has-${ex}`, cfg.sync.exclude.some((e) => e.includes(ex)), JSON.stringify(cfg.sync.exclude));
}
{
  const dir = project(
    { "src/a.ts": SDK + 't.track("x");\n' },
    { config: { apiKey: "", endpoint: "", events: [], functionWrappers: [], plugins: [], sync: { include: ["src/**/*.ts"], exclude: ["node_modules"] } } }
  );
  const r = run(["sync"], dir);
  const cfg = readConfig(dir);
  assert("config.sync-drops-an-empty-apiKey-line", !("apiKey" in cfg), JSON.stringify(cfg));
  assert("config.sync-drops-an-empty-endpoint-line", !("endpoint" in cfg), JSON.stringify(cfg));
  assert("config.no-legacy-key-warning-for-an-empty-key", !/legacy|inline/i.test(r.all), r.all);
}
{
  const dir = project(
    { "src/a.ts": SDK + 't.track("x");\n' },
    { config: { apiKey: "real-key", endpoint: "http://localhost:4999/api/v1/cli/events", events: [], functionWrappers: [], plugins: [], sync: { include: ["src/**/*.ts"], exclude: ["node_modules"] } } }
  );
  const r = run(["sync"], dir);
  const cfg = readConfig(dir);
  assert("config.a-real-inline-key-is-kept", cfg.apiKey === "real-key", JSON.stringify(cfg));
  assert("config.a-real-inline-key-is-warned-about", /apiKey/i.test(r.all) && /(deprecated|legacy|inline|EVENTRA_API_KEY)/i.test(r.all), r.all);
  assert("config.a-set-endpoint-is-kept", cfg.endpoint === "http://localhost:4999/api/v1/cli/events", JSON.stringify(cfg));
}

// ---------------------------------------------------------------------------
// 6. terminal output (2.7.9)
// ---------------------------------------------------------------------------
{
  // a name only in the committed eventra.json, with a bidi override and an escape sequence in it
  const evil = "gone‮evil\u001b[31mred";
  const dir = project(
    { "src/a.ts": SDK + 't.track("kept");\n' },
    { config: { events: ["kept", evil], functionWrappers: [], plugins: [], sync: { include: ["src/**/*.ts"], exclude: ["node_modules"] } } }
  );
  const c = run(["check"], dir);
  assert("terminal.check-reports-the-drift", c.code !== 0 && /gone/.test(c.all), c.all);
  assert("terminal.no-raw-escape-or-bidi-in-check-output", !c.all.includes("\u001b[31m") && !c.all.includes("‮"), JSON.stringify(c.all));
  info("terminal.check-drift-line", JSON.stringify(c.all.split("\n").find((l) => l.includes("gone")) ?? ""));
}
{
  const dir = project({ "src/a.ts": "export {};\n" }, { config: { events: [], functionWrappers: [], plugins: [], sync: { include: ["nothing/\u001b[2J**/*.ts"], exclude: [] } } });
  const r = run(["sync"], dir);
  assert("terminal.include-pattern-escaped-in-no-file-matched", /No file matched/i.test(r.all) && !r.all.includes("\u001b[2J"), JSON.stringify(r.all));
}
{
  const initJs = fs.readFileSync(path.join(fs.realpathSync(path.join(HERE, "..", "..", "node_modules", "@eventra_dev", "eventra-cli")), "dist", "cli", "init.js"), "utf8");
  assert("terminal.init-asks-for-the-key-hidden (type password, mask *)", /type:\s*"password"/.test(initJs) && /mask:\s*"\*"/.test(initJs), "init.js has no password prompt");
}

// ---------------------------------------------------------------------------
// 7. vue plugin: what a <script src> / <template src> may point at (1.3.5)
// ---------------------------------------------------------------------------
{
  const outside = fs.mkdtempSync(path.join(os.tmpdir(), "eventra-outside-"));
  const TRACK = (n) => `import { Eventra } from "@eventra_dev/eventra-sdk";\nconst t = new Eventra({ apiKey: "x" });\nt.track("${n}");\n`;
  fs.writeFileSync(path.join(outside, "evil.ts"), TRACK("outside_src_event"));
  fs.writeFileSync(path.join(outside, "evil.html"), '<button event="outside_template_event">x</button>\n');
  const dir = project(
    {
      "src/sub/inside.ts": TRACK("inside_src_event"),
      "src/sub/inside.html": '<button event="inside_template_event">x</button>\n',
      "src/In.vue": '<script src="./sub/inside.ts" lang="ts"></script>\n<template src="./sub/inside.html"></template>\n',
      "src/Out.vue": `<script src="${path.join(outside, "evil.ts")}" lang="ts"></script>\n<template src="${path.join(outside, "evil.html")}"></template>\n`,
      "src/Up.vue": `<script src="${path.relative(path.join(HERE, "x"), path.join(outside, "evil.ts"))}" lang="ts"></script>\n<template><div /></template>\n`,
      "src/Link.vue": '<script src="./link.ts" lang="ts"></script>\n<template><div /></template>\n',
      "src/Dev.vue": '<script src="/dev/zero" lang="ts"></script>\n<template><div event="dev_sibling_template">x</div></template>\n',
      "src/Passwd.vue": '<script src="/etc/passwd"></script>\n<template src="/etc/hostname"></template>\n',
    },
    { config: { events: [], functionWrappers: [], plugins: ["@eventra_dev/cli-plugin-vue"], sync: { include: ["src/**/*.vue"], exclude: ["node_modules"] } } }
  );
  fs.symlinkSync(path.join(outside, "evil.ts"), path.join(dir, "src", "link.ts"));
  const r = run(["sync"], dir, {}, 60_000);
  const ev = events(dir);
  assert("vuesrc.scan-ends (a device is not read into memory)", r.code !== 124, r.all);
  assert("vuesrc.script-src-inside-the-project-read", ev.includes("inside_src_event"), `${JSON.stringify(ev)} | ${r.all}`);
  assert("vuesrc.template-src-inside-the-project-read", ev.includes("inside_template_event"), `${JSON.stringify(ev)} | ${r.all}`);
  assert("vuesrc.absolute-path-outside-not-read", !ev.includes("outside_src_event") && !ev.includes("outside_template_event"), JSON.stringify(ev));
  assert("vuesrc.link-to-a-file-outside-not-read", !ev.includes("outside_src_event"), JSON.stringify(ev));
  assert("vuesrc.the-rest-of-a-file-with-a-refused-src-still-read", ev.includes("dev_sibling_template"), `${JSON.stringify(ev)} | ${r.all}`);
  info("vuesrc.output", r.all.replace(/\n/g, " | ").slice(0, 600));
  fs.rmSync(outside, { recursive: true, force: true });
}

for (const d of dirs) fs.rmSync(d, { recursive: true, force: true });
fs.rmSync(CONFIG_DIR, { recursive: true, force: true });
console.log(`\n=== Summary (2.7.11): ${pass} passed, ${fail} failed ===`);
if (fail) {
  for (const f of failures) console.log(` - ${f.name}: ${f.reason}`);
  process.exit(1);
}
