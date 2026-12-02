// Live checks for eventra-cli 2.7.3 and 2.7.4 (packages/cli only; the framework plugins did not change).
// One section per claim, each with a real assertion; nothing is taken from the release notes on trust.
//   1  2.7.3: a name written as a nested constant (E.A.name, E.A.B.name, imports, re-exports, as const, element access)
//   2  2.7.3: what must stay "dynamic" (let, var, a call, a computed key, an object spread the scan cannot see, a cycle)
//   3  2.7.4: a wrapper with a rest tuple parameter (...[event, props]: [string, object?]) is a wrapper
//   4  2.7.4/2.7.5: array patterns the scan does not follow are REPORTED (cause `pattern`), never silent
//   6  SDK 2.2.0 calls: withRequest() (found since 2.7.5) and the anonymousId options
//   5  sync reports every dynamic name instead of dropping it, and `check` agrees with `sync`
import { spawn, spawnSync } from "node:child_process";
import http from "node:http";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const EVENTRA_BIN = path.join(HERE, "..", "..", "node_modules", ".bin", "eventra");
const CONFIG_DIR = fs.mkdtempSync(path.join(os.tmpdir(), "eventra-config-274-"));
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
function project(files, { plugins = [], include = "src/**/*.ts", events = [], extraSync = {} } = {}) {
  const dir = fs.mkdtempSync(path.join(HERE, ".tmp-274-"));
  dirs.push(dir);
  fs.writeFileSync(
    path.join(dir, "eventra.json"),
    JSON.stringify(
      { apiKey: "", endpoint: "http://localhost:4000/x", events, functionWrappers: [], plugins, sync: { include: [include], exclude: ["node_modules"], ...extraSync } },
      null,
      2
    )
  );
  for (const [rel, text] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
    fs.writeFileSync(path.join(dir, rel), text);
  }
  return dir;
}
const events = (dir) => JSON.parse(fs.readFileSync(path.join(dir, "eventra.json"), "utf8")).events;
function run(args, cwd, env = {}, timeout = 120_000) {
  const r = spawnSync(EVENTRA_BIN, args, { cwd, env: { ...process.env, FORCE_COLOR: "0", EVENTRA_API_KEY: "k", ...env }, encoding: "utf8", timeout, input: "" });
  return { code: r.status ?? 124, all: (r.stdout ?? "") + (r.stderr ?? ""), stdout: r.stdout ?? "", stderr: r.stderr ?? "" };
}
const SDK = 'import { Eventra } from "@eventra_dev/eventra-sdk";\nconst t = new Eventra({ apiKey: "x" });\n';
const TIP = /Tip: no Eventra track\(\) call passes a userId/;
const dynamicLines = (all) => [...all.matchAll(/^~ (\S+?):(\d+) .*\[(\w+): /gm)].map((m) => `${m[1]}:${m[2]}`);

// ---------------------------------------------------------------------------
// 1. nested constants (2.7.3)
// ---------------------------------------------------------------------------
{
  const dir = project({
    "src/catalog.ts":
      'export const Ev = {\n  Billing: { Paid: { name: "billing_paid" }, Failed: { name: "billing_failed" }, Refund: { Partial: { name: "refund_partial" } } },\n  Send: { name: "send_feedback", channel: "x" },\n  Over: { name: "first", ...{ name: "second" } },\n  Short: { name: "shorthand_never_used" },\n} as const;\n' +
      'export const Re = Ev;\n' +
      'const pick = "name";\nexport const Keyed = { Item: { name: "keyed_item" } } as const;\n',
    "src/barrel.ts": 'export { Ev as Events, Re } from "./catalog";\n',
    "src/use.ts":
      SDK +
      'import { Ev, Re, Keyed } from "./catalog";\nimport { Events } from "./barrel";\n' +
      't.track(Ev.Send.name);\n' +
      't.track(Ev.Billing.Paid.name);\n' +
      't.track(Ev.Billing.Refund.Partial.name);\n' +
      't.track(Re.Billing.Failed.name);\n' +
      't.track(Events.Send.name);\n' +
      't.track(Ev.Billing["Paid"].name);\n' +
      't.track(Ev["Send"].name);\n' +
      't.track(Keyed.Item.name);\n' +
      't.track(Ev.Over.name);\n' +
      't.track({ name: Ev.Send.name } as any);\n' +
      'const local = { Group: { Item: { name: "local_nested" } } } as const;\nt.track(local.Group.Item.name);\n' +
      'namespace NS { export const E = { A: { name: "ns_nested" } }; }\nt.track(NS.E.A.name);\n',
  });
  const r = run(["sync"], dir);
  const ev = events(dir);
  const want = {
    "E.A.name": "send_feedback",
    "E.A.B.name": "billing_paid",
    "three levels E.A.B.C.name": "refund_partial",
    "through a re-exported alias (export const Re = Ev)": "billing_failed",
    "through an import with a renamed re-export (export { Ev as Events })": "send_feedback",
    "element access on the last step E.A['name']": "billing_paid",
    "element access in the middle E['A'].name": "send_feedback",
    "another file's catalog": "keyed_item",
    "a later key wins over an earlier one ({ name: 'first', ...{ name: 'second' } })": "second",
    "a constant declared in the same file": "local_nested",
  };
  for (const [label, name] of Object.entries(want)) assert(`nested.found.${label}`, ev.includes(name), `${name} not in ${JSON.stringify(ev)} | ${r.all}`);
  assert("nested.the-earlier-key-is-not-an-event", !ev.includes("first"), JSON.stringify(ev));
  assert("nested.unused-catalog-entries-are-not-events", !ev.includes("shorthand_never_used"), JSON.stringify(ev));
  assert("nested.no-dynamic-names-for-resolvable-chains", dynamicLines(r.all).length <= 1, r.all);
  info("nested.namespace-const", ev.includes("ns_nested") ? "found" : "not found (a const inside a namespace is not followed)");
  const c = run(["check"], dir);
  assert("nested.check-agrees-with-sync", c.code === 0, `${c.code} ${c.all}`);
}

// ---------------------------------------------------------------------------
// 2. what must stay dynamic (2.7.3)
// ---------------------------------------------------------------------------
{
  const dir = project({
    "src/neg.ts":
      SDK +
      'let L = { A: { name: "let_nested" } };\nvar V = { A: { name: "var_nested" } };\n' +
      'declare function make(): { A: { name: string } };\nconst fromCall = make();\n' +
      'declare const unknownObj: { name: string };\nconst Spread = { A: { name: "hidden", ...unknownObj } };\n' +
      'const k = "A" as string;\nconst C = { A: { name: "computed_key" } };\n' +
      'const Cyc: any = { A: null }; Cyc.A = Cyc;\n' +
      'let FlatLet = { n: "flat_let_obj" };\n' +
      "t.track(L.A.name);\n" +
      "t.track(V.A.name);\n" +
      "t.track(fromCall.A.name);\n" +
      "t.track(Spread.A.name);\n" +
      "t.track(C[k].name);\n" +
      "t.track(Cyc.A.A.name);\n" +
      "t.track(FlatLet.n);\n",
  });
  const r = run(["sync"], dir);
  const ev = events(dir);
  for (const n of ["let_nested", "var_nested", "hidden", "computed_key"]) assert(`dynamic.not-guessed.${n}`, !ev.includes(n), JSON.stringify(ev));
  const dyn = dynamicLines(r.all);
  assert("dynamic.six-names-reported-not-dropped", dyn.length === 6, `${dyn.length}: ${r.all}`);
  assert("dynamic.the-scan-says-it-was-not-clean", /not clean: 6 dynamic event names/.test(r.all), r.all);
  assert("dynamic.a-call-result-is-labelled-call", /\[call: the result of a call\]/.test(r.all), r.all);
  assert("dynamic.flat-let-object-still-resolves-as-before (documented difference: the flat branch does not require const)", ev.includes("flat_let_obj"), JSON.stringify(ev));
  const strict = run(["sync", "--strict"], dir);
  assert("dynamic.sync-strict-fails-on-dynamic-names", strict.code !== 0, `${strict.code} ${strict.all}`);
  const depth = project({
    "src/deep.ts": SDK + "const D = { a: { b: { c: { d: { e: { f: { g: { h: { i: { name: 'too_deep' } } } } } } } } } } as const;\nt.track(D.a.b.c.d.e.f.g.h.i.name);\nconst S = { a: { b: { name: 'shallow_ok' } } } as const;\nt.track(S.a.b.name);\n",
  });
  const rd = run(["sync"], depth);
  assert("dynamic.eight-steps-is-the-limit-shallower-chains-resolve", events(depth).includes("shallow_ok"), rd.all);
  info("dynamic.nine-steps", events(depth).includes("too_deep") ? "resolved" : "reported as dynamic (the step limit is 8)");
}

// ---------------------------------------------------------------------------
// 3. rest tuple wrappers (2.7.4)
// ---------------------------------------------------------------------------
{
  const dir = project({
    "src/w.ts":
      SDK +
      'function trackA(...[event, props]: [string, object?]) { t.track(event, { properties: props as any }); }\n' +
      'function trackB(ctx: number, ...[event]: [string]) { t.track(event); }\n' +
      'function trackC(...[, event]: [unknown, string]) { t.track(event); }\n' +
      'function trackD(...[{ name }]: [{ name: string }]) { t.track(name); }\n' +
      'function trackE(...[event]: [string]) { const e = event; t.track(e); }\n' +
      'const arrow = (...[event]: [string]) => t.track(event);\n' +
      'class Svc { send(...[event, p]: [string, object?]) { t.track(event, { properties: p as any }); } }\n' +
      'trackA("rt_a");\ntrackA("rt_a_props", { x: 1 });\n' +
      'trackB(1, "rt_b");\n' +
      'trackC(0, "rt_c");\n' +
      'trackD({ name: "rt_d" });\n' +
      'trackE("rt_e");\n' +
      'arrow("rt_arrow");\n' +
      'new Svc().send("rt_method");\n' +
      'declare const dyn: string;\ntrackA(dyn);\n',
  });
  const r = run(["sync"], dir);
  const ev = events(dir);
  const want = {
    "...[event, props]: [string, object?]": "rt_a", "the same wrapper with a second argument": "rt_a_props",
    "an argument before the rest parameter (offset 1)": "rt_b", "a hole in the pattern ...[, event]": "rt_c",
    "an object pattern inside the tuple ...[{ name }]": "rt_d", "a local alias of the tuple name": "rt_e",
    "an arrow function": "rt_arrow", "a class method": "rt_method",
  };
  for (const [label, name] of Object.entries(want)) assert(`rest-tuple.found.${label}`, ev.includes(name), `${name} not in ${JSON.stringify(ev)} | ${r.all}`);
  assert("rest-tuple.a-call-with-a-variable-is-reported-dynamic-not-dropped", dynamicLines(r.all).some((l) => l.endsWith(":" + (SDK.split("\n").length + 17))) || /trackA\(\.\.\.\) \[variable/.test(r.all), r.all);
  assert("rest-tuple.wrappers-are-counted", /Found \d+ events, \d+ function wrappers/.test(r.all) && !/, 0 function wrappers/.test(r.all), r.all);
  const c = run(["check"], dir);
  assert("rest-tuple.check-agrees-with-sync", c.code === 0 || !/not in eventra\.json/i.test(c.all), `${c.code} ${c.all}`);
}

// ---------------------------------------------------------------------------
// 4. array patterns the scan does not follow: reported since 2.7.5 (FINDINGS #18, was silent and listed as a wrapper)
// ---------------------------------------------------------------------------
{
  const dir = project({
    "src/gaps.ts":
      SDK +
      'function nestedRest(...[first, ...rest]: [string, ...string[]]) { t.track(first); t.track(rest[0]); }\n' +
      'function plainArray([event]: [string]) { t.track(event); }\n' +
      'function nestedArr(...[[a]]: [[string]]) { t.track(a); }\n' +
      'function inObj({ list: [x] }: { list: string[] }) { t.track(x); }\n' +
      'function viaConst([event]: [string]) { const e = event; t.track(e); }\n' +
      'function followed(...[event, props]: [string, object?]) { t.track(event); }\n' +
      'function followedObj(...[{ event }]: [{ event: string }]) { t.track(event); }\n' +
      'function indexed(...args: [string]) { t.track(args[0]); }\n' +
      'nestedRest("gap_nested_first", "gap_nested_rest");\n' +
      'plainArray(["gap_plain_array"]);\nnestedArr(["gap_nested_array"]);\ninObj({ list: ["gap_in_object"] });\nviaConst(["gap_via_const"]);\n' +
      'followed("ok_followed");\nfollowedObj({ event: "ok_followed_obj" });\nindexed("gap_indexed");\n',
  });
  const r = run(["sync"], dir);
  const ev = events(dir);
  const dynPattern = [...r.all.matchAll(/^~ (\S+?):(\d+) .*\[pattern: /gm)].map((m) => Number(m[2]));
  const firstLine = SDK.split("\n").length; // 1-based line of the first function below the header
  assert("pattern.the-followed-first-name-of-a-rest-tuple-is-found", ev.includes("gap_nested_first"), JSON.stringify(ev));
  for (const n of ["gap_nested_rest", "gap_plain_array", "gap_nested_array", "gap_in_object", "gap_via_const"]) assert(`pattern.names-behind-the-pattern-are-still-not-found.${n}`, !ev.includes(n), JSON.stringify(ev));
  assert("pattern.followed-forms-stay-wrappers", ev.includes("ok_followed") && ev.includes("ok_followed_obj"), JSON.stringify(ev));
  assert("pattern.five-track-calls-are-reported-with-cause-pattern", dynPattern.length === 5, `${dynPattern.length} | ${r.all}`);
  assert("pattern.the-message-says-the-calls-are-not-read", /the calls of this function are not read/.test(r.all), r.all);
  const wrapperBlock = r.all.split("Inside a wrapper")[1] ?? "";
  const patternLines = new Set(dynPattern);
  const wrapperLines = [...wrapperBlock.matchAll(/^~ \S+?:(\d+) /gm)].map((m) => Number(m[1]));
  // line of the nestedRest function holds one followed call and one pattern call, so it may appear in both blocks;
  // every OTHER pattern line must not be presented as a wrapper
  const falseWrapper = [...patternLines].filter((l) => wrapperLines.includes(l) && l !== firstLine);
  assert("pattern.pattern-calls-are-not-presented-as-wrappers (the untrue message of 2.7.4)", falseWrapper.length === 0, JSON.stringify({ patternLines: [...patternLines], wrapperLines }));
  assert("pattern.args[0]-on-a-rest-array-stays-dynamic-not-pattern", !ev.includes("gap_indexed") && /indexed\(\.\.\.\)|t\.track\(\.\.\.\) \[expression/.test(r.all), r.all);
  const strict = run(["sync", "--strict"], dir);
  assert("pattern.sync-strict-fails-on-them", strict.code !== 0, `${strict.code} ${strict.all}`);
  const chk = run(["check"], dir);
  assert("pattern.check-says-the-scan-is-not-clean", /not clean: \d+ dynamic event names/.test(chk.all), chk.all);
  // Analytics.track(category, action): two arguments make one name (seen in Outline) is not supported
  const two = project({ "src/two.ts": SDK + 'function track(category: string, action: string) { t.track(category + ":" + action); }\ntrack("billing", "paid");\n' });
  const rt = run(["sync"], two);
  info("gap.two-arguments-make-one-name", events(two).includes("billing:paid") ? "resolved" : "not resolved: " + (dynamicLines(rt.all).length ? "reported as dynamic" : "silent"));
}

// ---------------------------------------------------------------------------
// 6. SDK 2.2.0 calls: withRequest() is found since 2.7.5 (FINDINGS #17, was silent)
// ---------------------------------------------------------------------------
{
  const dir = project({
    "src/a.ts":
      SDK +
      'import type { EventraScope } from "@eventra_dev/eventra-sdk";\ndeclare const req: any;\n' +
      't.withRequest(req, "u").track("wr_chain");\n' +
      't.withRequest(req).track("wr_no_user");\n' +
      'const s = t.withRequest(req);\ns.track("wr_var");\n' +
      'const typed: EventraScope = t.withRequest(req, 1);\ntyped.track("wr_typed");\n' +
      't.withRequest(req)?.track("wr_optional");\n' +
      'let anyT: any = new Eventra({ apiKey: "y" });\nanyT.withRequest(req).track("wr_any_tracker");\n' +
      't.track("anon_option_on_track", { anonymousId: "abcdefgh12" });\n' +
      't.withUser("u", { anonymousId: "abcdefgh12" }).track("wu_with_anonymous_id");\n' +
      'class Other { withRequest(_r: unknown) { return { track(_n: string) {} }; } }\nnew Other().withRequest(req).track("other_withRequest_not_sdk");\n' +
      'export function dyn(n: string) { t.withRequest(req, "u").track(n); }\n',
  });
  const r = run(["sync"], dir);
  const ev = events(dir);
  for (const n of ["wr_chain", "wr_no_user", "wr_var", "wr_typed", "wr_optional", "wr_any_tracker", "anon_option_on_track", "wu_with_anonymous_id"]) assert(`sdk220.found.${n}`, ev.includes(n), `${JSON.stringify(ev)} | ${r.all}`);
  assert("sdk220.another-object-with-a-withRequest-method-is-not-counted", !ev.includes("other_withRequest_not_sdk"), JSON.stringify(ev));
  assert("sdk220.withRequest-inside-a-function-is-a-wrapper-like-withUser", /t\.withRequest\(req, "u"\)\.track\(\.\.\.\)/.test(r.all) && /Inside a wrapper/.test(r.all), r.all);
  const only = project({ "src/b.ts": SDK + 'declare const req: any;\nt.withRequest(req, "u").track("only_wr");\n' });
  run(["sync"], only);
  const chk = run(["check"], only);
  assert("sdk220.check-tip-is-silenced-by-withRequest (like withUser)", !TIP.test(chk.all), chk.all);
  const none = project({ "src/c.ts": SDK + 't.track("plain");\n' });
  run(["sync"], none);
  assert("sdk220.check-tip-still-shown-with-no-identity-call-at-all", TIP.test(run(["check"], none).all), "");
  const c = run(["check"], dir);
  assert("sdk220.check-agrees-with-sync", c.code === 0, `${c.code} ${c.all}`);
}

for (const d of dirs) fs.rmSync(d, { recursive: true, force: true });
fs.rmSync(CONFIG_DIR, { recursive: true, force: true });
console.log(`\n=== Summary (2.7.4): ${pass} passed, ${fail} failed ===`);
if (fail) {
  for (const f of failures) console.log(` - ${f.name}: ${f.reason}`);
  process.exit(1);
}
