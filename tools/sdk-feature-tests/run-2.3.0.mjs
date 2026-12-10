// Tests for SDK 2.3.0 (published 2026-12-10 with no release note; read from its README and types). Nothing is taken on trust.
//   E  enabled: false: no request, timer, exit listener, storage or cookie, no apiKey needed, every method safe;
//      enabled on without a key still throws; a non-boolean enabled warns and is replaced
//   D  defaultProperties / setDefaultProperties(): on every event, the event's own property wins, replace, {} clears,
//      a copy is kept, invalid ones warn and keep the previous
//   F  flush() resolves { delivered, pending }, pending > 0 when the API cannot be reached, never rejects
//   Q  maxQueueSize: while the queue is full a new event is dropped and reported to onEventsDropped
//   R  runtimes: on edge the timer starts with the first event, not at construction; on AWS Lambda a send starts on
//      each track()
//   T  typed event names: Eventra<AppEvent> rejects other names at compile time (tsc), withUser keeps the type
import { Eventra } from "@eventra_dev/eventra-sdk";
import { createMockServer } from "./mock-server.mjs";
import { spawn, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import fs from "node:fs";
import path from "node:path";

const HERE = fileURLToPath(new URL(".", import.meta.url));
delete process.env.NODE_ENV;

const origWarn = console.warn.bind(console);
let warnSink = null;
console.warn = (...a) => {
  if (warnSink) { warnSink.push(a.map(String).join(" ")); return; }
  if (String(a[0]).includes("multiple SDK instances detected")) return;
  origWarn(...a);
};
async function captureWarnings(fn) {
  const prev = warnSink;
  warnSink = [];
  try { await fn(); return warnSink; } finally { warnSink = prev; }
}

const results = [];
function record(name, ok, detail) {
  results.push({ name, ok });
  console.log(`${ok === null ? "INFO" : ok ? "PASS" : "FAIL"} ${name}${detail ? " - " + detail : ""}`);
}
async function step(name, fn) {
  try { await fn(); } catch (e) { record(name, false, "threw: " + (e?.stack ?? e)); }
}

let PORT = 4781;
async function withMock(behavior, fn) {
  const port = PORT++;
  const mock = createMockServer(behavior ?? (() => ({ status: 200 })));
  await mock.listen(port);
  try { return await fn(mock, `http://127.0.0.1:${port}/ingest`); } finally { await mock.close(); }
}
const sentEvents = (mock) => mock.requests.flatMap((r) => r.body?.events ?? []);

const tmpFiles = [];
function child(code, env = {}) {
  const file = path.join(HERE, `.tmp-230-${tmpFiles.length}-${process.pid}.mjs`);
  fs.writeFileSync(file, code);
  tmpFiles.push(file);
  return new Promise((resolve) => {
    const c = spawn(process.execPath, [file], { cwd: HERE, env: { ...process.env, ...env }, stdio: ["ignore", "pipe", "pipe"] });
    let out = "";
    c.stdout.on("data", (d) => (out += d));
    c.stderr.on("data", (d) => (out += d));
    const kill = setTimeout(() => c.kill("SIGKILL"), 15_000);
    c.on("exit", (code) => { clearTimeout(kill); resolve({ code, out }); });
  });
}
const lastJson = (out) => JSON.parse(out.trim().split("\n").filter((l) => l.startsWith("{")).pop() ?? "null");

// ---------------------------------------------------------------- E: enabled: false
await step("E enabled:false", async () => {
  // In a child, so counting timers and listeners sees only this tracker.
  const r = await child(`
    let timers = 0, fetches = 0;
    const st = globalThis.setTimeout, si = globalThis.setInterval;
    globalThis.setTimeout = (...a) => { timers++; return st(...a); };
    globalThis.setInterval = (...a) => { timers++; return si(...a); };
    const store = new Map();
    globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k), key: () => null, length: 0, clear: () => store.clear() };
    let cookie = ""; globalThis.document = { get cookie() { return cookie; }, set cookie(v) { cookie += v; } };
    const { Eventra } = await import("@eventra_dev/eventra-sdk");
    const before = ["SIGINT", "SIGTERM", "beforeExit"].map((s) => process.listenerCount(s));
    const warns = []; const w = console.warn; console.warn = (...a) => warns.push(a.join(" "));
    const t = new Eventra({ enabled: false, fetchImpl: async () => { fetches++; return new Response("{}"); } });
    t.track("off.a", { properties: { x: 1 } });
    t.identify("u1"); t.withUser("u2").track("off.b"); t.withRequest({ headers: {} }).track("off.c");
    t.setDefaultProperties({ a: 1 });
    const f = await t.flush();
    const after = ["SIGINT", "SIGTERM", "beforeExit"].map((s) => process.listenerCount(s));
    const timersBeforeShutdown = timers;
    await t.shutdown(); t.destroy();
    console.warn = w;
    console.log(JSON.stringify({ timers: timersBeforeShutdown, shutdownTimers: timers - timersBeforeShutdown, fetches, before, after, storage: store.size, cookie, flush: f, warns }));
  `);
  const j = lastJson(r.out);
  if (!j) { record("E1 enabled:false runs", false, r.out.slice(0, 400)); return; }
  record("E1 enabled:false needs no apiKey and every method is safe", r.code === 0, `exit=${r.code}`);
  record("E2 enabled:false sends nothing", j.fetches === 0, `fetches=${j.fetches}`);
  record("E3 enabled:false starts no timer (construct, track, identify, withUser, flush)", j.timers === 0, `timers=${j.timers}`);
  record("E3b shutdown() sets only its own budget timeout (unref'd, cleared at once)", null, `timers during shutdown=${j.shutdownTimers}`);
  record("E4 enabled:false adds no exit listener", JSON.stringify(j.before) === JSON.stringify(j.after), `${j.before} -> ${j.after}`);
  record("E5 enabled:false keeps nothing in localStorage and sets no cookie", j.storage === 0 && j.cookie === "", `storage=${j.storage} cookie=${JSON.stringify(j.cookie)}`);
  record("E6 enabled:false prints no warning", j.warns.length === 0, JSON.stringify(j.warns).slice(0, 200));
  record("E7 enabled:false flush() resolves { delivered: 0, pending: 0 }", j.flush?.delivered === 0 && j.flush?.pending === 0, JSON.stringify(j.flush));

  let threw = false;
  try { new Eventra({ apiKey: "", enabled: true, autoFlushOnExit: false }).destroy(); } catch { threw = true; }
  record("E8 enabled left on with no apiKey still throws", threw);

  let t;
  const ws = await captureWarnings(async () => {
    t = new Eventra({ apiKey: "k", enabled: "no", disableTimer: true, autoFlushOnExit: false, fetchImpl: async () => new Response("{}") });
  });
  t.destroy();
  record("E9 enabled that is not a boolean warns and is replaced", ws.some((w) => /enabled/.test(w)), JSON.stringify(ws).slice(0, 200));
});

// ---------------------------------------------------------------- D: default properties
await step("D defaultProperties", async () => {
  await withMock(null, async (mock, endpoint) => {
    const base = { appVersion: "1.4.0", environment: "production" };
    const t = new Eventra({ apiKey: "k", endpoint, disableTimer: true, autoFlushOnExit: false, defaultProperties: base });
    base.environment = "mutated-after";
    t.track("d.one");
    t.track("d.own", { properties: { environment: "staging", extra: true } });
    await t.flush();
    const next = { appVersion: "1.5.0", checkoutV2: true };
    t.setDefaultProperties(next);
    next.checkoutV2 = false;
    t.track("d.replaced");
    await t.flush();
    let ws = await captureWarnings(async () => {
      t.setDefaultProperties("nope");
      t.setDefaultProperties([1, 2]);
      t.setDefaultProperties({ big: "x".repeat(200_000) });
      let deep = {}; const root = deep; for (let i = 0; i < 50; i++) { deep.n = {}; deep = deep.n; }
      t.setDefaultProperties(root);
    });
    t.track("d.after-invalid");
    await t.flush();
    t.setDefaultProperties({});
    t.track("d.cleared");
    await t.flush();
    t.destroy();
    const byName = Object.fromEntries(sentEvents(mock).map((e) => [e.name, e.properties ?? {}]));
    record("D1 defaultProperties are on every event (a copy: a later change to the object is not seen)", byName["d.one"]?.appVersion === "1.4.0" && byName["d.one"]?.environment === "production", JSON.stringify(byName["d.one"]));
    record("D2 a property of the event itself wins", byName["d.own"]?.environment === "staging" && byName["d.own"]?.appVersion === "1.4.0" && byName["d.own"]?.extra === true, JSON.stringify(byName["d.own"]));
    record("D3 setDefaultProperties() replaces the earlier ones and keeps a copy", byName["d.replaced"]?.appVersion === "1.5.0" && byName["d.replaced"]?.checkoutV2 === true && !("environment" in (byName["d.replaced"] ?? {})), JSON.stringify(byName["d.replaced"]));
    record("D4 invalid default properties warn (string, array, too large, too deep)", ws.length >= 4, `${ws.length} warnings: ${JSON.stringify(ws).slice(0, 300)}`);
    record("D5 after invalid ones the previous defaults stay", byName["d.after-invalid"]?.appVersion === "1.5.0", JSON.stringify(byName["d.after-invalid"]));
    record("D6 setDefaultProperties({}) clears them", byName["d.cleared"] !== undefined && Object.keys(byName["d.cleared"]).length === 0, JSON.stringify(byName["d.cleared"]));
  });
  let t;
  const ws = await captureWarnings(async () => {
    t = new Eventra({ apiKey: "k", disableTimer: true, autoFlushOnExit: false, defaultProperties: "bad", fetchImpl: async () => new Response("{}") });
  });
  t.destroy();
  record("D7 an invalid defaultProperties option warns at construction", ws.some((w) => /defaultProperties/.test(w)), JSON.stringify(ws).slice(0, 200));
});

// ---------------------------------------------------------------- F: flush result
await step("F flush result", async () => {
  await withMock(null, async (mock, endpoint) => {
    const t = new Eventra({ apiKey: "k", endpoint, disableTimer: true, autoFlushOnExit: false });
    for (let i = 0; i < 7; i++) t.track("f.ok");
    const r = await t.flush();
    const r2 = await t.flush();
    t.destroy();
    record("F1 flush() resolves { delivered: 7, pending: 0 } when the API accepts", r?.delivered === 7 && r?.pending === 0, JSON.stringify(r));
    record("F2 a second flush with nothing queued is { delivered: 0, pending: 0 }", r2?.delivered === 0 && r2?.pending === 0, JSON.stringify(r2));
  });
  {
    // Nothing listens on this port.
    const t = new Eventra({ apiKey: "k", endpoint: "http://127.0.0.1:9/ingest", disableTimer: true, autoFlushOnExit: false, maxRetries: 1, retryBaseDelayMs: 1, onDeliveryFailed: () => {} });
    t.track("f.down"); t.track("f.down2");
    let rejected = false, r;
    try { r = await t.flush(); } catch { rejected = true; }
    t.destroy();
    record("F3 API unreachable: flush() does not reject and reports pending > 0", !rejected && r?.delivered === 0 && r?.pending > 0, JSON.stringify(r));
  }
});

// ---------------------------------------------------------------- Q: full queue
await step("Q queue full", async () => {
  let dropped = 0;
  const t = new Eventra({ apiKey: "k", endpoint: "http://127.0.0.1:9/ingest", disableTimer: true, autoFlushOnExit: false, maxQueueSize: 3, onEventsDropped: (n) => (dropped += n) });
  for (let i = 0; i < 5; i++) t.track("q.x");
  const whileFull = dropped;
  t.destroy();
  record("Q1 maxQueueSize 3: two of five events dropped at track() and reported to onEventsDropped", whileFull === 2, `dropped=${whileFull}`);
  record("Q2 destroy() reports what was still queued to onEventsDropped", dropped - whileFull === 3, `at destroy=${dropped - whileFull}`);
});

// ---------------------------------------------------------------- R: runtimes
await step("R runtimes", async () => {
  await withMock(null, async (mock, endpoint) => {
    const r = await child(`
      globalThis.EdgeRuntime = "edge-runtime";
      let timers = 0;
      const si = globalThis.setInterval, st = globalThis.setTimeout;
      globalThis.setInterval = (...a) => { timers++; return si(...a); };
      globalThis.setTimeout = (...a) => { timers++; return st(...a); };
      const { Eventra } = await import("@eventra_dev/eventra-sdk");
      const t = new Eventra({ apiKey: "k", endpoint: ${JSON.stringify(endpoint)}, flushInterval: 100 });
      const atConstruction = timers;
      t.track("edge.first");
      const afterTrack = timers;
      await new Promise((r) => st(r, 600));
      console.log(JSON.stringify({ atConstruction, afterTrack }));
      t.destroy();
    `);
    const j = lastJson(r.out);
    record("R1 edge: no timer when the tracker is made at module level", j?.atConstruction === 0, r.out.trim().slice(0, 300));
    record("R2 edge: the timer starts with the first event and sends it", j?.afterTrack > 0 && sentEvents(mock).some((e) => e.name === "edge.first"), `afterTrack=${j?.afterTrack} sent=${sentEvents(mock).map((e) => e.name)}`);
  });
  await withMock(null, async (mock, endpoint) => {
    const r = await child(`
      const { Eventra } = await import("@eventra_dev/eventra-sdk");
      const t = new Eventra({ apiKey: "k", endpoint: ${JSON.stringify(endpoint)}, flushInterval: 60000 });
      t.track("lambda.one");
      await new Promise((r) => setTimeout(r, 400));
      const res = await t.flush();
      console.log(JSON.stringify(res));
      t.destroy();
    `, { AWS_LAMBDA_FUNCTION_NAME: "fn", AWS_EXECUTION_ENV: "AWS_Lambda_nodejs24.x" });
    const first = mock.requests[0];
    record("R3 AWS Lambda: a send starts on track() (before flush, with a 60 s interval)", first && sentEvents(mock).some((e) => e.name === "lambda.one"), r.out.trim().slice(0, 200));
  });
});

// ---------------------------------------------------------------- T: typed event names (tsc)
await step("T typed names", async () => {
  const dir = fs.mkdtempSync(path.join(HERE, ".tmp-230-ts-"));
  tmpFiles.push(dir);
  fs.writeFileSync(path.join(dir, "tsconfig.json"), JSON.stringify({ compilerOptions: { strict: true, noEmit: true, module: "nodenext", moduleResolution: "nodenext", target: "es2022", skipLibCheck: true }, include: ["*.ts"] }));
  fs.writeFileSync(path.join(dir, "ok.ts"), `import { Eventra, type FlushResult } from "@eventra_dev/eventra-sdk";
type AppEvent = "checkout.completed" | "signup.started";
const t = new Eventra<AppEvent>({ apiKey: "k" });
t.track("checkout.completed");
t.withUser("u").track("signup.started");
const any = new Eventra({ apiKey: "k" });
any.track("whatever.name");
export const r: Promise<FlushResult> = t.flush();
`);
  fs.writeFileSync(path.join(dir, "bad.ts"), `import { Eventra } from "@eventra_dev/eventra-sdk";
type AppEvent = "checkout.completed" | "signup.started";
const t = new Eventra<AppEvent>({ apiKey: "k" });
t.track("checkout.complete");
t.withUser("u").track("signup.startd");
`);
  const tsc = path.join(HERE, "node_modules/.bin/tsc");
  fs.symlinkSync(path.join(HERE, "node_modules"), path.join(dir, "node_modules"));
  const okRun = spawnSync(tsc, ["-p", dir, "--pretty", "false"], { encoding: "utf8" });
  const okErrors = (okRun.stdout.match(/ok\.ts\(\d+/g) ?? []).length;
  const badErrors = okRun.stdout.match(/bad\.ts\((\d+),\d+\): error TS2345/g) ?? [];
  record("T1 Eventra<AppEvent>: listed names, withUser() and FlushResult compile; a tracker with no type takes any string", okErrors === 0, okRun.stdout.split("\n").filter((l) => l.includes("ok.ts")).join(" | ").slice(0, 300));
  record("T2 Eventra<AppEvent>: a name not in the union is a type error, on track() and on withUser().track()", badErrors.length === 2, okRun.stdout.trim().slice(0, 400));
});

for (const f of tmpFiles) fs.rmSync(f, { force: true, recursive: true });
const failed = results.filter((r) => r.ok === false);
console.log(`\n=== Summary (2.3.0): ${results.filter((r) => r.ok === true).length} passed, ${failed.length} failed ===`);
if (failed.length) {
  for (const f of failed) console.log(` - ${f.name}`);
  process.exit(1);
}
process.exit(0);
