// Tests for the SDK 2.2.2 to 2.2.5 release notes (Node side). Nothing is taken on trust.
//   P  2.2.3: one SIGINT / SIGTERM / beforeExit listener for every live instance, none left after the last destroy()
//   S  2.2.3: on a signal every instance flushes before the signal is re-raised; exitOnSignal: false on one turns it off
//   B  2.2.3: beforeExit flushes every instance when a script ends by itself
//   W  2.2.3: "multiple SDK instances detected" once while several are alive, again for a new crowd
//   C  2.2.3: anonymousIdFromRequest() given a Promise (Next 15 cookies() not awaited) warns once, still undefined
//   R  2.2.4 README: maxRetries above 20 falls back to 3 (with a warning), 0 still makes one attempt
import { Eventra, anonymousIdFromRequest } from "@eventra_dev/eventra-sdk";
import { createMockServer } from "./mock-server.mjs";
import { spawn } from "node:child_process";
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

let PORT = 4751;
async function withMock(behavior, fn) {
  const port = PORT++;
  const mock = createMockServer(behavior ?? (() => ({ status: 200 })));
  await mock.listen(port);
  try { return await fn(mock, `http://127.0.0.1:${port}/ingest`); } finally { await mock.close(); }
}
const sentNames = (mock) => mock.requests.flatMap((r) => r.body?.events ?? []).map((e) => e.name);

const tmpFiles = [];
function child(code, env = {}) {
  const file = path.join(HERE, `.tmp-225-${tmpFiles.length}-${process.pid}.mjs`);
  fs.writeFileSync(file, code);
  tmpFiles.push(file);
  const c = spawn(process.execPath, [file], { cwd: HERE, env: { ...process.env, ...env }, stdio: ["ignore", "pipe", "pipe"] });
  let out = "";
  c.stdout.on("data", (d) => (out += d));
  c.stderr.on("data", (d) => (out += d));
  const done = new Promise((resolve) => c.on("exit", (code, signal) => resolve({ code, signal, out })));
  const waitFor = (re, ms = 10_000) =>
    new Promise((resolve, reject) => {
      const t0 = Date.now();
      const tick = () => (re.test(out) ? resolve() : Date.now() - t0 > ms ? reject(new Error(`timeout waiting for ${re}: ${out}`)) : setTimeout(tick, 20));
      tick();
    });
  return { c, done, waitFor, get out() { return out; } };
}
const timeout = (p, ms) => Promise.race([p, new Promise((r) => setTimeout(() => r({ timedOut: true }), ms))]);

// ---------------------------------------------------------------- P
await step("P", async () => {
  const counts = () => ["SIGINT", "SIGTERM", "beforeExit"].map((s) => process.listenerCount(s));
  const base = counts();
  let maxWarning = false;
  const onWarn = (w) => { if (w.name === "MaxListenersExceededWarning") maxWarning = true; };
  process.on("warning", onWarn);
  const list = [];
  await captureWarnings(async () => {
    for (let i = 0; i < 12; i++) list.push(new Eventra({ apiKey: "k", endpoint: "http://127.0.0.1:9/x", disableTimer: true }));
  });
  const live = counts();
  record("P1 12 live instances add one listener per signal and one beforeExit, not 12", live.every((n, i) => n === base[i] + 1), `base=${base} live=${live}`);
  for (const t of list.slice(0, 11)) t.destroy();
  record("P2 the shared listeners stay while one instance is alive", counts().every((n, i) => n === base[i] + 1), `${counts()}`);
  list[11].destroy();
  record("P3 none left after the last destroy()", counts().every((n, i) => n === base[i]), `${counts()}`);
  await new Promise((r) => setImmediate(r));
  process.off("warning", onWarn);
  record("P4 no MaxListenersExceededWarning", !maxWarning, "");
  const off = new Eventra({ apiKey: "k", endpoint: "http://127.0.0.1:9/x", disableTimer: true, autoFlushOnExit: false });
  record("P5 autoFlushOnExit: false adds no listener", counts().every((n, i) => n === base[i]), `${counts()}`);
  off.destroy();
});

// ---------------------------------------------------------------- S
const SIGNAL_CHILD = (endpoint, opts2 = "") => `
import { Eventra } from "@eventra_dev/eventra-sdk";
const a = new Eventra({ apiKey: "k", endpoint: "${endpoint}", disableTimer: true });
const b = new Eventra({ apiKey: "k", endpoint: "${endpoint}", disableTimer: true ${opts2} });
a.track("s.first");
b.track("s.second");
setInterval(() => {}, 1000);
console.log("ready");
`;
await step("S", async () => {
  // a slow server: the second instance's request is still running when the first has finished
  await withMock((i) => ({ status: 200, delayMs: 300 }), async (mock, endpoint) => {
    const ch = child(SIGNAL_CHILD(endpoint));
    await ch.waitFor(/ready/);
    ch.c.kill("SIGTERM");
    const r = await timeout(ch.done, 15_000);
    const names = sentNames(mock);
    record("S1 SIGTERM with two instances: both flush before the process ends", names.includes("s.first") && names.includes("s.second"), JSON.stringify(names));
    record("S2 the process then ends by the re-raised SIGTERM", r.signal === "SIGTERM" || r.code === 143, `code=${r.code} signal=${r.signal} ${r.timedOut ? "timed out" : ""}`);
  });
  await withMock(null, async (mock, endpoint) => {
    const ch = child(SIGNAL_CHILD(endpoint, ", exitOnSignal: false"));
    await ch.waitFor(/ready/);
    ch.c.kill("SIGINT");
    const r = await timeout(ch.done, 2_500);
    const names = sentNames(mock);
    record("S3 exitOnSignal: false on one instance: both still flush", names.includes("s.first") && names.includes("s.second"), JSON.stringify(names));
    record("S4 ... and nobody re-raises: the process keeps running", r.timedOut === true, JSON.stringify(r));
    ch.c.kill("SIGKILL");
    await ch.done;
  });
});

// ---------------------------------------------------------------- B
await step("B", async () => {
  await withMock(null, async (mock, endpoint) => {
    const ch = child(`
import { Eventra } from "@eventra_dev/eventra-sdk";
const a = new Eventra({ apiKey: "k", endpoint: "${endpoint}", disableTimer: true });
const b = new Eventra({ apiKey: "k", endpoint: "${endpoint}", disableTimer: true });
a.track("b.first");
b.track("b.second");
`);
    const r = await timeout(ch.done, 15_000);
    const names = sentNames(mock);
    record("B1 a script that ends by itself sends the events of both instances (beforeExit)", names.includes("b.first") && names.includes("b.second"), JSON.stringify(names));
    record("B2 ... and exits with 0", r.code === 0, JSON.stringify({ code: r.code, signal: r.signal, out: r.out?.slice(0, 300) }));
    record("B3 one 'multiple SDK instances' warning for the two", (r.out?.match(/multiple SDK instances detected/g) ?? []).length === 1, r.out?.slice(0, 400));
  });
});

// ---------------------------------------------------------------- W
await step("W", async () => {
  const mkq = () => new Eventra({ apiKey: "k", endpoint: "http://127.0.0.1:9/x", disableTimer: true, autoFlushOnExit: false });
  let first = [], second = [];
  const w1 = await captureWarnings(async () => {
    const xs = [mkq(), mkq(), mkq(), mkq()];
    first = xs;
  });
  const n1 = w1.filter((w) => w.includes("multiple SDK instances detected")).length;
  record("W1 four live instances: the warning is printed once", n1 === 1, `count=${n1}`);
  for (const x of first) x.destroy();
  const w2 = await captureWarnings(async () => { second = [mkq(), mkq()]; });
  const n2 = w2.filter((w) => w.includes("multiple SDK instances detected")).length;
  record("W2 after all were destroyed, a new crowd is reported again", n2 === 1, `count=${n2}`);
  for (const x of second) x.destroy();
  const w3 = await captureWarnings(async () => { const x = mkq(); x.destroy(); });
  record("W3 a single instance gives no warning", !w3.some((w) => w.includes("multiple SDK instances")), JSON.stringify(w3));
});

// ---------------------------------------------------------------- C
await step("C", async () => {
  // run in a child: the warning is printed once per process, and this process may already have printed it
  const ch = child(`
import { anonymousIdFromRequest } from "@eventra_dev/eventra-sdk";
const store = { get: (n) => (n === "eventra_aid" ? { name: n, value: "anon_aaaabbbbccccdddd" } : undefined) };
const out = [];
const w = console.warn; console.warn = (...a) => out.push(a.join(" "));
const r1 = anonymousIdFromRequest(Promise.resolve(store));
const r2 = anonymousIdFromRequest({ cookies: Promise.resolve(store) });
const r3 = anonymousIdFromRequest(Promise.resolve(store));
const r4 = anonymousIdFromRequest(store);
console.warn = w;
console.log(JSON.stringify({ r1: r1 ?? null, r2: r2 ?? null, r3: r3 ?? null, r4, warns: out }));
`);
  const r = await timeout(ch.done, 10_000);
  const j = JSON.parse(r.out.trim().split("\n").pop());
  record("C1 a Promise of the store gives undefined", j.r1 === null && j.r2 === null && j.r3 === null, r.out);
  record("C2 it warns that cookies() must be awaited", j.warns.length >= 1 && /await/i.test(j.warns[0]), JSON.stringify(j.warns));
  record("C3 ... once per process (bare Promise and { cookies: Promise } together)", j.warns.length === 1, JSON.stringify(j.warns));
  record("C4 an awaited store is still read", j.r4 === "anon_aaaabbbbccccdddd", j.r4);
});

// ---------------------------------------------------------------- R
await step("R", async () => {
  for (const [label, maxRetries, expected, warn] of [
    ["R1 maxRetries 25 (above 20) uses the default 3 attempts", 25, 3, true],
    ["R2 maxRetries 20 is kept (20 attempts)", 20, 20, false],
    ["R3 maxRetries 0 still makes one attempt", 0, 1, false],
  ]) {
    await withMock(() => ({ status: 503 }), async (mock, endpoint) => {
      let t;
      const ws = await captureWarnings(async () => {
        t = new Eventra({ apiKey: "k", endpoint, disableTimer: true, autoFlushOnExit: false, maxRetries, retryBaseDelayMs: 1, onDeliveryFailed: () => {} });
        t.track("r.x");
        await t.flush();
      });
      t.destroy();
      const gotWarn = ws.some((w) => /maxRetries/.test(w));
      record(label, mock.requests.length === expected && gotWarn === warn, `requests=${mock.requests.length} warn=${gotWarn} ${JSON.stringify(ws).slice(0, 200)}`);
    });
  }
});

for (const f of tmpFiles) fs.rmSync(f, { force: true });
const failed = results.filter((r) => r.ok === false);
console.log(`\n=== Summary (2.2.5): ${results.filter((r) => r.ok === true).length} passed, ${failed.length} failed ===`);
if (failed.length) {
  for (const f of failed) console.log(` - ${f.name}`);
  process.exit(1);
}
process.exit(0);
