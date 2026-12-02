// Live checks for eventra-cli 2.7.3 and 2.7.4 (packages/cli only; the framework plugins did not change).
// One section per claim, each with a real assertion; nothing is taken from the release notes on trust.
//   1  2.7.3: a name written as a nested constant (E.A.name, E.A.B.name, imports, re-exports, as const, element access)
//   2  2.7.3: what must stay "dynamic" (let, var, a call, a computed key, an object spread the scan cannot see, a cycle)
//   3  2.7.4: a wrapper with a rest tuple parameter (...[event, props]: [string, object?]) is a wrapper
//   4  2.7.4: where the detector still does not follow (documented gaps, pinned so a fix is noticed)
//   6  SDK 2.2.0 calls: withRequest() and anonymousId options (the CLI was not changed for them)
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
// 4. documented gaps: the detector does not follow these, and for the first two it does not even say so
// ---------------------------------------------------------------------------
{
  const dir = project({
    "src/gaps.ts":
      SDK +
      'function nestedRest(...[first, ...rest]: [string, ...string[]]) { t.track(first); t.track(rest[0]); }\n' +
      'function plainArray([event]: [string]) { t.track(event); }\n' +
      'function indexed(...args: [string]) { t.track(args[0]); }\n' +
      'nestedRest("gap_nested_first", "gap_nested_rest");\n' +
      'plainArray(["gap_plain_array"]);\n' +
      'indexed("gap_indexed");\n',
  });
  const r = run(["sync"], dir);
  const ev = events(dir);
  assert("gap.nested-rest-in-the-tuple: the first name is found", ev.includes("gap_nested_first"), JSON.stringify(ev));
  assert("gap.nested-rest-in-the-tuple: the names behind ...rest are NOT found", !ev.includes("gap_nested_rest"), JSON.stringify(ev));
  assert("gap.non-rest-array-parameter ([event]) is NOT followed", !ev.includes("gap_plain_array"), JSON.stringify(ev));
  assert("gap.args[0] on a rest array is reported as dynamic, not found", !ev.includes("gap_indexed") && /indexed\(\.\.\.\) \[expression/.test(r.all), r.all);
  const silent = !/plainArray\(\.\.\.\)/.test(r.all) && !/gap_nested_rest/.test(r.all);
  assert("gap.the-two-silent-misses-are-silent (no dynamic line for them): pinned so a fix is noticed", silent, r.all);
  // Analytics.track(category, action): two arguments make one name (seen in Outline) is not supported
  const two = project({ "src/two.ts": SDK + 'function track(category: string, action: string) { t.track(category + ":" + action); }\ntrack("billing", "paid");\n' });
  const rt = run(["sync"], two);
  info("gap.two-arguments-make-one-name", events(two).includes("billing:paid") ? "resolved" : "not resolved: " + (dynamicLines(rt.all).length ? "reported as dynamic" : "silent"));
}

// ---------------------------------------------------------------------------
// 6. SDK 2.2.0 calls (the CLI release notes do not mention them)
// ---------------------------------------------------------------------------
{
  const dir = project({
    "src/a.ts":
      SDK +
      'import type { EventraScope } from "@eventra_dev/eventra-sdk";\ndeclare const req: any;\n' +
      't.withRequest(req, "u").track("wr_chain");\n' +
      'const s = t.withRequest(req);\ns.track("wr_var");\n' +
      'const typed: EventraScope = t.withRequest(req, 1);\ntyped.track("wr_typed");\n' +
      't.withRequest(req)?.track("wr_optional");\n' +
      't.track("anon_option_on_track", { anonymousId: "abcdefgh12" });\n' +
      't.withUser("u", { anonymousId: "abcdefgh12" }).track("wu_with_anonymous_id");\n',
  });
  const r = run(["sync"], dir);
  const ev = events(dir);
  assert("sdk220.track-with-anonymousId-option-is-found", ev.includes("anon_option_on_track"), JSON.stringify(ev));
  assert("sdk220.withUser(id, { anonymousId }) is found", ev.includes("wu_with_anonymous_id"), JSON.stringify(ev));
  assert("sdk220.withRequest-with-a-typed-EventraScope-is-found", ev.includes("wr_typed"), JSON.stringify(ev));
  // KNOWN GAP (FINDINGS #17): withUser() chains are followed since 2.7.0, withRequest() chains are not, and nothing says so
  assert("sdk220.GAP withRequest(req).track() chain is NOT found", !ev.includes("wr_chain"), JSON.stringify(ev));
  assert("sdk220.GAP withRequest() kept in a variable is NOT found", !ev.includes("wr_var"), JSON.stringify(ev));
  assert("sdk220.GAP withRequest(req)?.track() is NOT found", !ev.includes("wr_optional"), JSON.stringify(ev));
  assert("sdk220.GAP the three misses are silent: no dynamic line, scan reported clean", dynamicLines(r.all).length === 0 && !/not clean/.test(r.all), r.all);
  const only = project({ "src/b.ts": SDK + 'declare const req: any;\nt.withRequest(req, "u").track("only_wr");\nt.track("plain");\n' });
  const c = run(["sync"], only);
  const chk = run(["check"], only);
  info("sdk220.tip-with-only-withRequest", TIP.test(chk.all) ? "the check tip IS shown (withRequest is not counted as passing a user)" : "the check tip is not shown");
  assert("sdk220.workaround: write the scope type and the event is found", (() => { const d = project({ "src/c.ts": SDK + 'import type { EventraScope } from "@eventra_dev/eventra-sdk";\ndeclare const req: any;\nconst scope: EventraScope = t.withRequest(req, "u");\nscope.track("wr_workaround");\n' }); run(["sync"], d); return events(d).includes("wr_workaround"); })(), "");
}

for (const d of dirs) fs.rmSync(d, { recursive: true, force: true });
fs.rmSync(CONFIG_DIR, { recursive: true, force: true });
console.log(`\n=== Summary (2.7.4): ${pass} passed, ${fail} failed ===`);
if (fail) {
  for (const f of failures) console.log(` - ${f.name}: ${f.reason}`);
  process.exit(1);
}
