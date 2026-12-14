// Live checks for eventra-cli 2.8.0 and cli-plugin-angular 1.3.10 (published 2026-12-11 with no release note; the
// items come from the diff of the npm tarballs against 2.7.12 / 1.3.9):
//   1  event names follow the SDK's rule: any character is kept (emoji, ! ? %, a tab), NUL and line breaks are
//      removed, the name is trimmed and cut to 64 without splitting an emoji; only a name left empty is rejected
//   2  send: `complete` is true only when `check --strict` would pass; the reasons are printed when it is false;
//      `dynamicEvents` makes a scan with dynamic names complete again
//   3  send: an empty event list goes out only as a complete snapshot (the code lost its last event); an empty list
//      that is a missing sync is still refused
//   4  engines: node >= 20.19.0
//   5  angular 1.3.10: an .html file no component uses gives no events and a note; a real template still does
import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(HERE, "..", "..");
const EVENTRA_BIN = path.join(ROOT, "node_modules", ".bin", "eventra");
const CONFIG_DIR = fs.mkdtempSync(path.join(os.tmpdir(), "eventra-config-280-"));
process.env.EVENTRA_CONFIG_DIR = CONFIG_DIR;

let pass = 0;
let fail = 0;
const failures = [];
const assert = (name, cond, reason) => {
  if (cond) {
    pass++;
    console.log(`PASS ${name}`);
  } else {
    fail++;
    failures.push({ name, reason });
    console.log(`FAIL ${name} (${String(reason ?? "assertion failed").slice(0, 600)})`);
  }
};

const dirs = [];
function project(files, { include = "src/**/*.{ts,tsx}", plugins = [], extra = {} } = {}) {
  const dir = fs.mkdtempSync(path.join(HERE, ".tmp-280-"));
  dirs.push(dir);
  fs.writeFileSync(
    path.join(dir, "eventra.json"),
    JSON.stringify({ events: [], functionWrappers: [], plugins, sync: { include: [include], exclude: ["node_modules"] }, ...extra }, null, 2)
  );
  for (const [rel, text] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
    fs.writeFileSync(path.join(dir, rel), text);
  }
  return dir;
}
const readConfig = (dir) => JSON.parse(fs.readFileSync(path.join(dir, "eventra.json"), "utf8"));
const events = (dir) => readConfig(dir).events;
function run(args, cwd, env = {}) {
  const r = spawnSync(EVENTRA_BIN, args, { cwd, env: { ...process.env, FORCE_COLOR: "0", EVENTRA_API_KEY: "k", ...env }, encoding: "utf8", timeout: 120_000, input: "" });
  return { code: r.status ?? 124, all: (r.stdout ?? "") + (r.stderr ?? "") };
}
const SDK = 'import { Eventra } from "@eventra_dev/eventra-sdk";\nexport const t = new Eventra({ apiKey: "x" });\n';

// A listener that answers `send` and keeps every body it got.
const bodies = [];
const server = http.createServer((req, res) => {
  let b = "";
  req.on("data", (c) => (b += c));
  req.on("end", () => {
    try { bodies.push(JSON.parse(b)); } catch { bodies.push(null); }
    res.writeHead(200, { "content-type": "application/json" }).end('{"ok":true}');
  });
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const ENDPOINT = `http://127.0.0.1:${server.address().port}/cli/events`;
// spawnSync blocks the event loop, so the listener cannot answer; send runs through an async child instead.
function sendAsync(dir, env = {}) {
  const before = bodies.length;
  return new Promise((resolve) => {
    const p = spawn(EVENTRA_BIN, ["send"], {
      cwd: dir,
      env: { ...process.env, FORCE_COLOR: "0", EVENTRA_API_KEY: "k", EVENTRA_ENDPOINT: ENDPOINT, GITHUB_REF_NAME: "main", ...env },
      stdio: ["ignore", "pipe", "pipe"],
    });
    let all = "";
    p.stdout.on("data", (c) => (all += c));
    p.stderr.on("data", (c) => (all += c));
    p.on("close", (code) => resolve({ code, all, body: bodies.slice(before).at(-1) }));
  });
}

// ---------------------------------------------------------------------------
// 1. names follow the SDK's rule
// ---------------------------------------------------------------------------
{
  const long = "a".repeat(63) + "🚀tail"; // the 64 limit falls inside the emoji
  const dir = project({
    "src/tracker.ts": SDK,
    "src/a.ts":
      'import { t } from "./tracker";\n' +
      't.track("Launch! 🚀");\n' +
      't.track("Really? 100%");\n' +
      't.track("tab\\there");\n' +
      't.track("nul\\u0000gone");\n' +
      't.track("  padded  ");\n' +
      't.track("   ");\n' +
      `t.track(${JSON.stringify(long)});\n` +
      't.track("Заказ оформлен");\n',
  });
  const r = run(["sync"], dir);
  const ev = events(dir);
  assert("names.emoji-and-bang-kept", ev.includes("Launch! 🚀"), JSON.stringify(ev));
  assert("names.question-and-percent-kept", ev.includes("Really? 100%"), JSON.stringify(ev));
  assert("names.tab-kept", ev.includes("tab\there"), JSON.stringify(ev));
  assert("names.nul-removed", ev.includes("nulgone"), JSON.stringify(ev));
  assert("names.trimmed", ev.includes("padded") && !ev.includes("  padded  "), JSON.stringify(ev));
  assert("names.blank-not-listed", !ev.some((e) => e.trim() === ""), JSON.stringify(ev));
  assert("names.blank-reported", /empty/i.test(r.all), r.all);
  const cut = ev.find((e) => e.startsWith("aaaa"));
  assert("names.cut-to-64-without-splitting-the-emoji", cut === "a".repeat(63), JSON.stringify(cut));
  assert("names.other-scripts-kept", ev.includes("Заказ оформлен"), JSON.stringify(ev));
  const strict = run(["check", "--strict"], dir);
  assert("names.blank-fails-strict", strict.code === 1, strict.all);
}

// ---------------------------------------------------------------------------
// 2. send: complete only when check --strict passes, with the reasons
// ---------------------------------------------------------------------------
{
  const dir = project({
    "src/tracker.ts": SDK,
    "src/a.ts": 'import { t } from "./tracker";\ndeclare function getName(): string;\nt.track("known");\nt.track(getName());\n',
  });
  run(["sync"], dir);
  const s1 = await sendAsync(dir);
  assert("send.dynamic-name-makes-it-incomplete", s1.code === 0 && s1.body?.complete === false, `${s1.code} ${JSON.stringify(s1.body)} ${s1.all}`);
  assert("send.reason-printed", /marked incomplete/.test(s1.all) && /dynamic/i.test(s1.all), s1.all);

  const cfg = readConfig(dir);
  cfg.dynamicEvents = ["from_f"];
  fs.writeFileSync(path.join(dir, "eventra.json"), JSON.stringify(cfg, null, 2));
  run(["sync"], dir);
  const s2 = await sendAsync(dir);
  assert("send.dynamicEvents-makes-it-complete", s2.body?.complete === true, `${JSON.stringify(s2.body)} ${s2.all}`);
  assert("send.branch-still-sent", s2.body?.branch === "main", JSON.stringify(s2.body));

  // out of date: a new call not synced
  fs.appendFileSync(path.join(dir, "src/a.ts"), 't.track("not_synced_yet");\n');
  const s3 = await sendAsync(dir);
  assert("send.out-of-date-incomplete-with-reason", s3.body?.complete === false && /out of date/.test(s3.all), `${JSON.stringify(s3.body)} ${s3.all}`);
}

// ---------------------------------------------------------------------------
// 3. send: an empty list
// ---------------------------------------------------------------------------
{
  // the code lost its last event: a clean scan of at least one file that agrees with eventra.json
  const clean = project({ "src/tracker.ts": SDK, "src/a.ts": 'import { t } from "./tracker";\nexport const x = t;\n' });
  run(["sync"], clean);
  const s1 = await sendAsync(clean);
  assert("empty.complete-snapshot-sent", s1.code === 0 && Array.isArray(s1.body?.events) && s1.body.events.length === 0 && s1.body.complete === true, `${s1.code} ${JSON.stringify(s1.body)} ${s1.all}`);
  assert("empty.says-so", /empty snapshot/.test(s1.all), s1.all);

  // a missing sync: events in code, an empty list in eventra.json
  const stale = project({ "src/tracker.ts": SDK, "src/a.ts": 'import { t } from "./tracker";\nt.track("in_code");\n' });
  const s2 = await sendAsync(stale);
  assert("empty.missing-sync-refused", s2.code === 1 && s2.body === undefined && /Run 'eventra sync'/.test(s2.all), `${s2.code} ${JSON.stringify(s2.body)} ${s2.all}`);
}

// ---------------------------------------------------------------------------
// 4. engines
// ---------------------------------------------------------------------------
{
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, "node_modules", "@eventra_dev", "eventra-cli", "package.json"), "utf8"));
  assert("engines.node-20.19", pkg.engines?.node === ">=20.19.0", JSON.stringify(pkg.engines));
}

// ---------------------------------------------------------------------------
// 5. angular 1.3.10: .html no component uses
// ---------------------------------------------------------------------------
{
  const dir = project(
    {
      "src/tracker.ts": SDK,
      "src/app/x.component.ts": 'import { Component } from "@angular/core";\nimport "../tracker";\n@Component({ selector: "x", templateUrl: "./x.component.html" })\nexport class X {}\n',
      "src/app/x.component.html": '<button event="ng_real_template">x</button>\n',
      "src/app/layout.ts": 'import { Component } from "@angular/core";\n@Component({ selector: "l", templateUrl: "./shell.html" })\nexport class L {}\n',
      "src/app/shell.html": '<button event="ng_named_by_templateurl">x</button>\n',
      "src/static/landing.html": '<button event="ng_static_page_a">a</button><button event="ng_static_page_b">b</button>\n',
    },
    { include: "src/**/*.{ts,html}", plugins: ["@eventra_dev/cli-plugin-angular"] }
  );
  const r = run(["sync"], dir);
  const ev = events(dir);
  assert("ng.real-template-read", ev.includes("ng_real_template"), `${JSON.stringify(ev)} ${r.all}`);
  assert("ng.templateurl-template-read", ev.includes("ng_named_by_templateurl"), `${JSON.stringify(ev)} ${r.all}`);
  assert("ng.unused-html-not-counted", !ev.includes("ng_static_page_a") && !ev.includes("ng_static_page_b"), JSON.stringify(ev));
  assert("ng.unused-html-note", /2 event attributes not counted/.test(r.all) && /landing\.html/.test(r.all), r.all);
}

server.close();
for (const d of dirs) fs.rmSync(d, { recursive: true, force: true });
fs.rmSync(CONFIG_DIR, { recursive: true, force: true });
console.log(`\n=== Summary (2.8.0): ${pass} passed, ${fail} failed ===`);
if (fail) {
  for (const f of failures) console.log(` - ${f.name}: ${f.reason}`);
  process.exit(1);
}
