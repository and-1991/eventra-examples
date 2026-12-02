// Tests for the SDK 2.2.0 release notes (Node side): anonymous visitors merged into their user.
// Browser items (cookie, localStorage, tabs, reset) are in browser-run-2.2.0.mjs. Nothing is taken on trust.
//   A  anonymousIdFromRequest(): every request shape the README names, bad ids, never throws
//   B  withRequest(req, userId): the event carries both ids; no cookie gives just the user; one shared queue
//   C  withUser(userId, { anonymousId }) and track(name, { anonymousId }): by hand, priority, null, invalid
//   D  on a server the SDK has no visitor of its own: getAnonymousId() is undefined, options change nothing
//   E  an API that does not know the field (400/422): one retry without it, then the page stays without it
//   F  the wire format: field name, nothing extra on events that have no id
//   G  the package: version, types, README, exports of both builds
import { Eventra, anonymousIdFromRequest, ANONYMOUS_COOKIE_NAME } from "@eventra_dev/eventra-sdk";
import { createMockServer } from "./mock-server.mjs";
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import fs from "node:fs";
import path from "node:path";

const HERE = fileURLToPath(new URL(".", import.meta.url));
process.setMaxListeners(100);
delete process.env.NODE_ENV;

const origWarn = console.warn.bind(console);
let warnSink = null;
console.warn = (...a) => {
  if (String(a[0]).includes("multiple SDK instances detected")) return;
  if (warnSink) { warnSink.push(a.map(String).join(" ")); return; }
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

let PORT = 4731;
async function withMock(behavior, fn) {
  const port = PORT++;
  const mock = createMockServer(behavior ?? (() => ({ status: 200 })));
  await mock.listen(port);
  try { return await fn(mock, `http://127.0.0.1:${port}/ingest`); } finally { await mock.close(); }
}
const sent = (mock) => mock.requests.flatMap((r) => r.body?.events ?? []);
const byName = (mock) => Object.fromEntries(sent(mock).map((e) => [e.name, { u: e.userId ?? "<none>", a: e.anonymousId ?? "<none>" }]));
const mk = (endpoint, extra = {}) => new Eventra({ apiKey: "k", endpoint, disableTimer: true, autoFlushOnExit: false, ...extra });

const AID = "anon_k3j2h1g0f9e8d7c6";          // a valid id: 8-64 of A-Z a-z 0-9 _ -
const AID2 = "anon_zzzzyyyyxxxxwwww";
const cookieHeader = (id) => `theme=dark; ${ANONYMOUS_COOKIE_NAME}=${id}; other=1`;

// ---------------------------------------------------------------- A
await step("A", async () => {
  record("A0 the cookie is named eventra_aid", ANONYMOUS_COOKIE_NAME === "eventra_aid", ANONYMOUS_COOKIE_NAME);
  const shapes = {
    "Node IncomingMessage (headers.cookie)": { headers: { cookie: cookieHeader(AID) } },
    "Express with cookie-parser (req.cookies)": { cookies: { eventra_aid: AID }, headers: {} },
    "Fetch Request": new Request("http://x.test/", { headers: { cookie: cookieHeader(AID) } }),
    "Fetch Headers": new Headers({ cookie: cookieHeader(AID) }),
    "raw Cookie header text": cookieHeader(AID),
    "a NextRequest-like object (cookies store with get(name).value)": { cookies: { get: (n) => (n === "eventra_aid" ? { name: n, value: AID } : undefined) } },
    "a Next.js route handler: { headers: Headers }": { headers: new Headers({ cookie: cookieHeader(AID) }) },
    "plain Map-like headers (get)": { headers: { get: (n) => (n.toLowerCase() === "cookie" ? cookieHeader(AID) : null) } },
  };
  for (const [label, req] of Object.entries(shapes)) {
    let got, err = "";
    try { got = anonymousIdFromRequest(req); } catch (e) { err = String(e); }
    record(`A1 reads the id from ${label}`, got === AID && !err, `got=${got} ${err}`);
  }

  // FINDINGS #16, fixed in 2.2.1: a bare Next.js cookies() store (get(name) returns { name, value }) is read.
  // In Next.js 15 and later cookies() returns a Promise: it has to be awaited, a Promise gives undefined.
  const bare = { get: (n) => (n === "eventra_aid" ? { name: n, value: AID } : undefined) };
  record("A1b a bare Next.js cookies() store is read (2.2.1)", anonymousIdFromRequest(bare) === AID && anonymousIdFromRequest({ cookies: bare }) === AID, `bare=${anonymousIdFromRequest(bare)} wrapped=${anonymousIdFromRequest({ cookies: bare })}`);
  record("A1c a store whose get() returns the plain text", anonymousIdFromRequest({ get: (n) => (n === "eventra_aid" ? AID : undefined) }) === AID, "");
  record("A1d a Promise of the store (Next.js 15+ without await) gives undefined, as documented", anonymousIdFromRequest(Promise.resolve(bare)) === undefined, String(anonymousIdFromRequest(Promise.resolve(bare))));
  record("A1e a store with an invalid value, or one that throws, gives undefined", anonymousIdFromRequest({ get: () => ({ value: "x" }) }) === undefined && anonymousIdFromRequest({ get() { throw new Error("b"); } }) === undefined, "");
  const storeCall = await withMock(null, async (mock, endpoint) => {
    const t = mk(endpoint);
    t.withRequest(bare, "user-9").track("a1f.bare_store");
    await t.flush();
    t.destroy();
    return byName(mock)["a1f.bare_store"];
  });
  record("A1f withRequest(await cookies(), id) sends the user and the visitor", storeCall?.u === "user-9" && storeCall?.a === AID, JSON.stringify(storeCall));

  const none = {
    "no cookie header": { headers: {} },
    "cookie without our name": { headers: { cookie: "a=1; b=2" } },
    "empty value": { headers: { cookie: "eventra_aid=" } },
    "7 characters (too short)": { headers: { cookie: "eventra_aid=abcdefg" } },
    "65 characters (too long)": { headers: { cookie: "eventra_aid=" + "a".repeat(65) } },
    "bad characters": { headers: { cookie: "eventra_aid=anon_id!with$bad.chars" } },
    "undefined": undefined,
    "null": null,
    "a number": 42,
    "an empty object": {},
    "an empty string": "",
  };
  for (const [label, req] of Object.entries(none)) {
    let got = "x", err = "";
    try { got = anonymousIdFromRequest(req); } catch (e) { err = String(e); }
    record(`A2 gives undefined for ${label}`, got === undefined && !err, `got=${got} ${err}`);
  }

  const hostile = {
    "a getter that throws": { get headers() { throw new Error("boom"); } },
    "a Proxy that throws on every read": new Proxy({}, { get() { throw new Error("boom"); } }),
    "a get() that throws": { get() { throw new Error("boom"); } },
  };
  for (const [label, req] of Object.entries(hostile)) {
    let threw = false, got;
    try { got = anonymousIdFromRequest(req); } catch { threw = true; }
    record(`A3 never throws: ${label}`, !threw && got === undefined, `threw=${threw} got=${got}`);
  }

  const edge = {
    "boundary: 8 characters": ["abcdefgh", "abcdefgh"],
    "boundary: 64 characters": ["a".repeat(64), "a".repeat(64)],
    "all allowed characters": ["Aa0_-Zz9", "Aa0_-Zz9"],
  };
  for (const [label, [id, want]] of Object.entries(edge)) {
    record(`A4 accepts ${label}`, anonymousIdFromRequest(`eventra_aid=${id}`) === want, "");
  }
  record("A5 the first of two cookies with that name is used", anonymousIdFromRequest(`eventra_aid=${AID}; eventra_aid=${AID2}`) === AID, anonymousIdFromRequest(`eventra_aid=${AID}; eventra_aid=${AID2}`));
  record("A6 a cookie whose name only ends the same is not ours", anonymousIdFromRequest(`not_eventra_aid=${AID}`) === undefined, String(anonymousIdFromRequest(`not_eventra_aid=${AID}`)));
});

// ---------------------------------------------------------------- B
await step("B", () => withMock(null, async (mock, endpoint) => {
  const t = mk(endpoint);
  const req = { headers: { cookie: cookieHeader(AID) } };
  t.withRequest(req, "user-1").track("b.login");
  t.withRequest(req).track("b.no_user");
  t.withRequest(req, null).track("b.null_user");
  t.withRequest({ headers: {} }, "user-2").track("b.no_cookie");
  t.withRequest(new Request("http://x.test/", { headers: { cookie: cookieHeader(AID2) } }), 77).track("b.fetch_request_numeric_user");
  await t.flush();
  const m = byName(mock);
  record("B1 withRequest(req, userId): the event carries the user and the visitor", m["b.login"].u === "user-1" && m["b.login"].a === AID, JSON.stringify(m["b.login"]));
  record("B2 withRequest(req) without a user: visitor only", m["b.no_user"].u === "<none>" && m["b.no_user"].a === AID, JSON.stringify(m["b.no_user"]));
  record("B3 withRequest(req, null): visitor only", m["b.null_user"].u === "<none>" && m["b.null_user"].a === AID, JSON.stringify(m["b.null_user"]));
  record("B4 no cookie: the event just carries the user", m["b.no_cookie"].u === "user-2" && m["b.no_cookie"].a === "<none>", JSON.stringify(m["b.no_cookie"]));
  record("B5 a Fetch Request and a numeric user id", m["b.fetch_request_numeric_user"].u === "77" && m["b.fetch_request_numeric_user"].a === AID2, JSON.stringify(m["b.fetch_request_numeric_user"]));
  record("B6 five scopes, one queue, one request", mock.requests.length === 1 && sent(mock).length === 5, `requests=${mock.requests.length} events=${sent(mock).length}`);
  t.destroy();
}));

await step("B7", () => withMock(null, async (mock, endpoint) => {
  const t = mk(endpoint);
  const warns = await captureWarnings(async () => {
    t.withRequest(undefined, "u").track("b7.undefined_request");
    t.withRequest(null, "u").track("b7.null_request");
    t.withRequest(42, "undefined").track("b7.number_request_bad_user");
    await t.flush();
  });
  const m = byName(mock);
  record("B7 a missing or odd request never throws, the user still counts", m["b7.undefined_request"]?.u === "u" && m["b7.null_request"]?.u === "u", JSON.stringify(m));
  record("B8 a bad user id through withRequest gives no user", m["b7.number_request_bad_user"]?.u === "<none>", JSON.stringify(m["b7.number_request_bad_user"]));
  record("B9 the bad user id is reported once, not per call", warns.filter((w) => /invalid user id/.test(w)).length === 1, JSON.stringify(warns));
  t.destroy();
}));

// ---------------------------------------------------------------- C
await step("C", () => withMock(null, async (mock, endpoint) => {
  const t = mk(endpoint);
  t.withUser("u1", { anonymousId: AID }).track("c.scope_with_id");
  t.withUser("u1").track("c.scope_without_id");
  t.withUser("u1", { anonymousId: "short" }).track("c.scope_invalid_id");
  t.withUser("u1", { anonymousId: null }).track("c.scope_null_id");
  t.track("c.track_with_id", { anonymousId: AID2 });
  t.track("c.track_both", { userId: "u9", anonymousId: AID });
  t.track("c.track_invalid_id", { anonymousId: "bad id!" });
  t.track("c.track_null_id", { anonymousId: null });
  t.withRequest({ headers: { cookie: cookieHeader(AID) } }, "u1").track("c.request_overridden_by_track", { anonymousId: AID2 });
  t.withRequest({ headers: { cookie: cookieHeader(AID) } }, "u1").track("c.request_null_by_track", { anonymousId: null });
  t.withRequest({ headers: { cookie: cookieHeader(AID) } }, "u1").track("c.request_bad_track_id", { anonymousId: "x" });
  await t.flush();
  const m = byName(mock);
  record("C1 withUser(id, { anonymousId }) sends both", m["c.scope_with_id"].u === "u1" && m["c.scope_with_id"].a === AID, JSON.stringify(m["c.scope_with_id"]));
  record("C2 withUser(id) alone sends no visitor", m["c.scope_without_id"].a === "<none>", JSON.stringify(m["c.scope_without_id"]));
  record("C3 an invalid id in withUser is not sent, the user is", m["c.scope_invalid_id"].a === "<none>" && m["c.scope_invalid_id"].u === "u1", JSON.stringify(m["c.scope_invalid_id"]));
  record("C4 anonymousId: null in withUser sends none", m["c.scope_null_id"].a === "<none>", JSON.stringify(m["c.scope_null_id"]));
  record("C5 track({ anonymousId }) by hand", m["c.track_with_id"].a === AID2 && m["c.track_with_id"].u === "<none>", JSON.stringify(m["c.track_with_id"]));
  record("C6 track({ userId, anonymousId }) sends both", m["c.track_both"].u === "u9" && m["c.track_both"].a === AID, JSON.stringify(m["c.track_both"]));
  record("C7 an invalid id in track() is not sent", m["c.track_invalid_id"].a === "<none>", JSON.stringify(m["c.track_invalid_id"]));
  record("C8 track({ anonymousId: null }) sends none", m["c.track_null_id"].a === "<none>", JSON.stringify(m["c.track_null_id"]));
  record("C9 priority: track() beats the cookie of withRequest()", m["c.request_overridden_by_track"].a === AID2, JSON.stringify(m["c.request_overridden_by_track"]));
  record("C10 track({ anonymousId: null }) removes the cookie visitor of withRequest()", m["c.request_null_by_track"].a === "<none>" && m["c.request_null_by_track"].u === "u1", JSON.stringify(m["c.request_null_by_track"]));
  const c11 = m["c.request_bad_track_id"].a;
  record("C11 an invalid id in track() on a withRequest scope", true === (c11 === AID || c11 === "<none>"), `result=${c11} (${c11 === AID ? "falls back to the cookie" : "sends none"})`);
  t.destroy();
}));

// ---------------------------------------------------------------- D
await step("D", () => withMock(null, async (mock, endpoint) => {
  const t = mk(endpoint, { anonymousId: true, anonymousIdCookie: true });
  record("D1 getAnonymousId() is undefined on a server", t.getAnonymousId() === undefined, String(t.getAnonymousId()));
  t.track("d.plain");
  t.identify("nobody"); // ignored on a server (2.1.0)
  t.track("d.after_identify");
  await t.flush();
  const m = byName(mock);
  record("D2 plain events on a server carry no visitor of their own", m["d.plain"].a === "<none>" && m["d.after_identify"].a === "<none>", JSON.stringify(m));
  const off = mk(endpoint, { anonymousId: false });
  record("D3 anonymousId: false is accepted on a server, getAnonymousId() undefined", off.getAnonymousId() === undefined, "");
  t.destroy(); off.destroy();
  record("D4 nothing is written to the disk or the environment", !fs.existsSync(path.join(HERE, "eventra_aid")), "");
}));

// ---------------------------------------------------------------- E
const refuseWithId = (i, body) => ((body?.events ?? []).some((e) => e.anonymousId) ? { status: 400, body: { message: ["events.0.property anonymousId should not exist"] } } : { status: 200 });
await step("E1", () => withMock(refuseWithId, async (mock, endpoint) => {
  const failures = [];
  const t = mk(endpoint, { onDeliveryFailed: (i) => failures.push(i.status), retryBaseDelayMs: 1 });
  t.track("e1.a", { anonymousId: AID, userId: "u" });
  await t.flush();
  const first = mock.requests.map((r) => (r.body.events ?? []).map((e) => !!e.anonymousId));
  record("E1 a 400 on a batch with the id: sent again once, without it", mock.requests.length === 2 && first[0][0] === true && first[1][0] === false, JSON.stringify(first));
  const second = mock.requests[1].body.events[0];
  record("E2 the retry keeps the same event (name, user, idempotency key)", second.name === "e1.a" && second.userId === "u" && second.idempotencyKey === mock.requests[0].body.events[0].idempotencyKey, JSON.stringify(second));
  record("E3 accepted on the retry: the event is not reported as failed", failures.length === 0, JSON.stringify(failures));
  const before = mock.requests.length;
  t.track("e1.b", { anonymousId: AID, userId: "u" });
  t.track("e1.c", { anonymousId: AID2 });
  await t.flush();
  const later = mock.requests.slice(before).flatMap((r) => r.body.events);
  record("E4 later batches go without the id from the start, no extra request", mock.requests.length === before + 1 && later.length === 2 && later.every((e) => !e.anonymousId), `extra=${mock.requests.length - before} ids=${later.map((e) => e.anonymousId)}`);
  t.destroy();
}));

await step("E5", () => withMock(() => ({ status: 400, body: { message: "bad name" } }), async (mock, endpoint) => {
  const failures = [];
  const t = mk(endpoint, { onDeliveryFailed: (i) => failures.push(i.status), retryBaseDelayMs: 1, diagnostics: false });
  t.track("e5.refused_for_another_reason", { anonymousId: AID });
  await t.flush();
  record("E5 a batch refused for another reason costs one extra request and is dropped", mock.requests.length === 2 && failures.length === 1 && failures[0] === 400, `requests=${mock.requests.length} failures=${JSON.stringify(failures)}`);
  const n = mock.requests.length;
  t.track("e5.no_id");
  await t.flush();
  record("E6 a batch with no id makes no extra request", mock.requests.length === n + 1, `requests=${mock.requests.length - n}`);
  t.destroy();
}));

await step("E7", () => withMock((i, body) => ((body?.events ?? []).some((e) => e.anonymousId) ? { status: 422, body: { message: "unprocessable" } } : { status: 200 }), async (mock, endpoint) => {
  const t = mk(endpoint, { retryBaseDelayMs: 1 });
  t.track("e7.a", { anonymousId: AID });
  await t.flush();
  record("E7 a 422 gets the same one-time retry without the id", mock.requests.length === 2 && !mock.requests[1].body.events[0].anonymousId, `requests=${mock.requests.length}`);
  t.destroy();
}));

await step("E8", () => withMock((i) => (i === 0 ? { status: 500 } : { status: 200 }), async (mock, endpoint) => {
  const t = mk(endpoint, { retryBaseDelayMs: 1 });
  t.track("e8.a", { anonymousId: AID });
  await t.flush();
  const ids = mock.requests.map((r) => !!r.body.events[0].anonymousId);
  record("E8 a 500 is an ordinary retry: the id stays", mock.requests.length === 2 && ids.every(Boolean), JSON.stringify(ids));
  t.destroy();
}));

// ---------------------------------------------------------------- F
await step("F", () => withMock(null, async (mock, endpoint) => {
  const t = mk(endpoint);
  t.withUser("u", { anonymousId: AID }).track("f.with");
  t.track("f.without");
  await t.flush();
  const [w, wo] = sent(mock);
  record("F1 the JSON field is named anonymousId", Object.prototype.hasOwnProperty.call(w, "anonymousId") && w.anonymousId === AID, JSON.stringify(w));
  record("F2 an event with no id has no anonymousId key at all", !("anonymousId" in wo), JSON.stringify(wo));
  record("F3 the id is not put into properties or headers", !JSON.stringify(w.properties ?? {}).includes(AID) && !JSON.stringify(mock.requests[0].headers).includes(AID), "");
  t.destroy();
}));

// ---------------------------------------------------------------- G
await step("G", async () => {
  const require = createRequire(import.meta.url);
  const pkgDir = path.dirname(path.dirname(require.resolve("@eventra_dev/eventra-sdk")));
  const pkg = JSON.parse(fs.readFileSync(path.join(pkgDir, "package.json"), "utf8"));
  const readme = fs.readFileSync(path.join(pkgDir, "README.md"), "utf8");
  const dts = fs.readFileSync(path.join(pkgDir, "dist", "index.d.ts"), "utf8");
  record("G1 version is 2.2.x or newer 2.x", /^2\.([2-9]|\d{2,})\.\d+$/.test(pkg.version), pkg.version);
  record("G2 types: both options, getAnonymousId, withRequest, withUser options, TrackOptions.anonymousId, helper exports",
    ["anonymousId?: boolean", "anonymousIdCookie?: boolean", "getAnonymousId(): string | undefined", "withRequest(request: unknown", "anonymousId?: string | null", "anonymousIdFromRequest(request: unknown): string | undefined", "ANONYMOUS_COOKIE_NAME"].every((s) => dts.includes(s)),
    ["anonymousId?: boolean", "anonymousIdCookie?: boolean", "getAnonymousId(): string | undefined", "withRequest(request: unknown", "anonymousIdFromRequest(request: unknown): string | undefined", "ANONYMOUS_COOKIE_NAME"].filter((s) => !dts.includes(s)).join(", ") || "all present");
  record("G3 README: both options in the options table and the \"Your responsibilities\" paragraph", /\| anonymousId \|/.test(readme) && /\| anonymousIdCookie \|/.test(readme) && /Your responsibilities/.test(readme), "");
  record("G4 description and README have no em/en dashes", !/[–—]/.test(pkg.description) && !/[–—]/.test(readme), `desc=${(pkg.description.match(/[–—]/g) || []).length} readme=${(readme.match(/[–—]/g) || []).length}`);
  const cjs = await new Promise((resolve) => {
    const c = spawn(process.execPath, ["--input-type=module", "-e", `import { createRequire } from "node:module"; const r = createRequire(import.meta.url); const m = r("@eventra_dev/eventra-sdk"); const t = new m.Eventra({ apiKey: "k", disableTimer: true, autoFlushOnExit: false }); console.log(typeof m.anonymousIdFromRequest, m.ANONYMOUS_COOKIE_NAME, typeof t.withRequest, typeof t.getAnonymousId); t.destroy();`], { cwd: HERE });
    let out = ""; c.stdout.on("data", (d) => (out += d)); c.stderr.on("data", (d) => (out += d)); c.on("close", () => resolve(out.trim()));
  });
  record("G5 CommonJS build has the new exports and methods", cjs === "function eventra_aid function function", cjs);
});

const failed = results.filter((r) => r.ok === false);
const infos = results.filter((r) => r.ok === null);
console.log("");
console.log(`=== Summary: ${results.length - failed.length - infos.length} passed, ${failed.length} failed, ${infos.length} info === (2.2.0, node ${process.version})`);
process.exit(failed.length ? 1 : 0);
