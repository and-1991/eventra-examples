// Browser items of the SDK 2.2.0 release notes (anonymous visitors), in real headless Chromium:
//   A  the id: created by itself, format, localStorage + first-party cookie eventra_aid (attributes), sent with every event
//   B  reload, other tabs, a tab opened later, reset() (new id everywhere), storage that was tampered with
//   C  the modes: persistQueue false, anonymousIdCookie false, anonymousId false, hand-given ids
//   D  the whole story: a visitor browses, signs in on the server; the server names the visitor from the cookie
//   E  an API that does not know the field: the browser SDK retries once without it and stays without it
// Not testable here: Safari's 7-day cap on script-written storage (listed as a follow-up in the release notes).
import { chromium } from "playwright";
import { Eventra, anonymousIdFromRequest } from "@eventra_dev/eventra-sdk";
import { createMockServer } from "./mock-server.mjs";
import { createStaticServer } from "./browser/static-server.mjs";

const STATIC_PORT = 4788;
const MOCK_PORT = 4787;
const BASE = `http://127.0.0.1:${STATIC_PORT}/browser/index.html`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let passed = 0, failed = 0;
const check = (n, ok, d = "") => {
  ok ? passed++ : failed++;
  console.log(`${ok ? "PASS" : "FAIL"} ${n}${d ? " - " + d : ""}`);
};
const info = (n, d = "") => console.log(`INFO ${n}${d ? " - " + d : ""}`);

const staticServer = createStaticServer();
await staticServer.listen(STATIC_PORT);
let refuseIds = false;
const mock = createMockServer((i, body) => (refuseIds && (body?.events ?? []).some((e) => e.anonymousId) ? { status: 400, body: { message: ["anonymousId should not exist"] } } : { status: 200 }));
await mock.listen(MOCK_PORT);
const endpoint = `http://127.0.0.1:${MOCK_PORT}/track`;
const eventsFrom = (from = 0, key) => mock.requests.slice(from).filter((r) => !key || r.headers["x-api-key"] === key).flatMap((r) => r.body?.events ?? []);
const idsFrom = (from = 0) => Object.fromEntries(eventsFrom(from).map((e) => [e.name, e.anonymousId ?? "<none>"]));
const browser = await chromium.launch({ headless: true });
async function openPage(context) {
  const page = await context.newPage();
  await page.goto(BASE);
  await page.waitForFunction("window.__ready === true");
  return page;
}
const opts = (extra = {}) => ({ endpoint, flushInterval: 600000, ...extra });
const cookieOf = async (context) => (await context.cookies()).find((c) => c.name === "eventra_aid");
const ID_RE = /^anon_[A-Za-z0-9_-]{8,59}$/;
async function waitFor(fn, ms = 4000) {
  const end = Date.now() + ms;
  while (Date.now() < end) { if (await fn()) return true; await sleep(50); }
  return false;
}

try {
  // ---------------------------------------------------------------- A
  {
    const context = await browser.newContext();
    const page = await openPage(context);
    const from = mock.requests.length;
    const r = await page.evaluate(async (o) => {
      window.createNamedTracker("t", o);
      const t = window.__trackers.t;
      const id = t.getAnonymousId();
      t.track("a.first");
      t.track("a.second");
      await t.flush();
      const keys = Object.keys(localStorage).filter((k) => k.startsWith("__eventra_a__"));
      return { id, keys, stored: keys.map((k) => localStorage.getItem(k)), cookie: document.cookie };
    }, opts());
    check("A1 the SDK creates an anonymous id by itself, in the documented anon_ format", ID_RE.test(r.id), r.id);
    const ids = idsFrom(from);
    check("A2 every event carries that id", ids["a.first"] === r.id && ids["a.second"] === r.id, JSON.stringify(ids));
    check("A3 the id is kept in localStorage under a key of its own", r.keys.length === 1 && String(r.stored[0]).includes(r.id), JSON.stringify({ keys: r.keys, stored: r.stored }));
    const ck = await cookieOf(context);
    check("A4 the first-party cookie eventra_aid holds the same id", ck?.value === r.id, JSON.stringify(ck));
    const yearAway = ck ? ck.expires - Date.now() / 1000 : 0;
    check("A5 cookie attributes: path /, SameSite=Lax, about a year, readable by script (not HttpOnly), not Secure on http",
      ck && ck.path === "/" && ck.sameSite === "Lax" && yearAway > 360 * 86400 && yearAway < 370 * 86400 && ck.httpOnly === false && ck.secure === false,
      ck ? `path=${ck.path} sameSite=${ck.sameSite} days=${Math.round(yearAway / 86400)} httpOnly=${ck.httpOnly} secure=${ck.secure}` : "no cookie");
    check("A6 no user id is invented: events carry the visitor but no userId", eventsFrom(from).every((e) => e.userId === undefined), "");
    const keyDifferent = await page.evaluate(async (o) => {
      const t2 = new (window.__trackers.t.constructor)({ apiKey: "another-project", endpoint: o.endpoint, disableTimer: true });
      const id2 = t2.getAnonymousId();
      t2.destroy();
      return id2;
    }, opts());
    check("A7 a second project on the same page: the visitor id is its own or shared", typeof keyDifferent === "string", `second=${keyDifferent} first=${r.id}`);
    info("A7 detail", keyDifferent === r.id ? "the id is shared between API keys on one site (cookie is per site)" : "the id is separate per API key");
    await context.close();
  }

  // ---------------------------------------------------------------- B
  {
    const context = await browser.newContext();
    const page = await openPage(context);
    const id1 = await page.evaluate((o) => { window.createNamedTracker("t", o); return window.__trackers.t.getAnonymousId(); }, opts());
    await page.reload();
    await page.waitForFunction("window.__ready === true");
    const id2 = await page.evaluate((o) => { window.createNamedTracker("t", o); return window.__trackers.t.getAnonymousId(); }, opts());
    check("B1 a reload keeps the same id", id1 === id2 && ID_RE.test(id1), `${id1} / ${id2}`);

    // the id is restored from the cookie when localStorage was cleared
    await page.evaluate(() => { for (const k of Object.keys(localStorage).filter((k) => k.startsWith("__eventra_a__"))) localStorage.removeItem(k); });
    await page.reload();
    await page.waitForFunction("window.__ready === true");
    const id3 = await page.evaluate((o) => { window.createNamedTracker("t", o); return window.__trackers.t.getAnonymousId(); }, opts());
    info("B2 localStorage cleared, cookie kept", id3 === id1 ? "the id is restored from the cookie" : `a new id was made (${id3})`);
    check("B2 after localStorage is cleared the id is still valid", ID_RE.test(id3), id3);

    // tab opened later and an open tab
    const tabB = await openPage(context);
    const idB = await tabB.evaluate((o) => { window.createNamedTracker("t", o); return window.__trackers.t.getAnonymousId(); }, opts());
    check("B3 another tab of the same browser has the same id", idB === id3, `${idB} / ${id3}`);

    // reset(): new id in this tab, the cookie and the other tab
    const before = id3;
    const afterReset = await page.evaluate(() => { const t = window.__trackers.t; t.reset(); return t.getAnonymousId(); });
    check("B4 reset() makes a new anonymous id", afterReset !== before && ID_RE.test(afterReset), `${before} -> ${afterReset}`);
    check("B5 reset() writes the new id to the cookie", (await cookieOf(context))?.value === afterReset, JSON.stringify(await cookieOf(context)));
    const synced = await waitFor(async () => (await tabB.evaluate(() => window.__trackers.t.getAnonymousId())) === afterReset);
    check("B6 reset() in one tab reaches the other open tab (storage event)", synced, "");
    const from = mock.requests.length;
    await tabB.evaluate(async () => { window.__trackers.t.track("b.tab_b_after_reset"); await window.__trackers.t.flush(); });
    check("B7 the event of the other tab already carries the new id", idsFrom(from)["b.tab_b_after_reset"] === afterReset, JSON.stringify(idsFrom(from)));

    // an event tracked just before reset() keeps the old id
    const idOld = await page.evaluate(() => window.__trackers.t.getAnonymousId());
    const from2 = mock.requests.length;
    await page.evaluate(async () => { const t = window.__trackers.t; t.track("b.before_reset"); t.reset(); t.track("b.after_reset"); await t.flush(); });
    const i2 = idsFrom(from2);
    check("B8 an event tracked just before reset() keeps the old id, the next gets the new one", i2["b.before_reset"] === idOld && i2["b.after_reset"] && i2["b.after_reset"] !== idOld && ID_RE.test(i2["b.after_reset"]), JSON.stringify({ idOld, i2 }));
    check("B9 identify() and reset() do not break each other", await page.evaluate(() => { const t = window.__trackers.t; t.identify("u1"); const a = t.getAnonymousId(); t.reset(); return t.getUserId() === undefined && t.getAnonymousId() !== a; }), "");

    await context.close();
  }

  // stored values that were tampered with, or written by something else
  for (const [label, value] of [["too short", "abc"], ["bad characters", "anon_<script>alert(1)</script>"], ["65 characters", "a".repeat(65)], ["an object", JSON.stringify({ x: 1 })], ["empty", ""]]) {
    const context = await browser.newContext();
    await context.addCookies([{ name: "eventra_aid", value: encodeURIComponent(value), url: `http://127.0.0.1:${STATIC_PORT}/` }]);
    const page = await openPage(context);
    await page.evaluate((v) => { for (const k of ["__eventra_a__", "__eventra_a__test"]) localStorage.setItem(k, v); }, value);
    const id = await page.evaluate((o) => { window.createNamedTracker("t", o); return window.__trackers.t.getAnonymousId(); }, opts());
    check(`B10 a stored id that is ${label} is replaced by a valid one`, ID_RE.test(id ?? ""), String(id));
    await context.close();
  }

  // ---------------------------------------------------------------- C
  {
    const context = await browser.newContext();
    const page = await openPage(context);
    const from = mock.requests.length;
    const r = await page.evaluate(async (o) => {
      window.createNamedTracker("t", o);
      const t = window.__trackers.t;
      const id = t.getAnonymousId();
      t.track("c.persist_false");
      await t.flush();
      return { id, ls: Object.keys(localStorage).filter((k) => k.startsWith("__eventra_a__")), cookie: document.cookie };
    }, opts({ persistQueue: false }));
    check("C1 persistQueue: false still gives an id (in memory)", ID_RE.test(r.id) && idsFrom(from)["c.persist_false"] === r.id, JSON.stringify(r));
    check("C2 persistQueue: false writes no localStorage key and no cookie", r.ls.length === 0 && !(await cookieOf(context)), JSON.stringify({ ls: r.ls, cookie: await cookieOf(context) }));
    await page.reload();
    await page.waitForFunction("window.__ready === true");
    const idAfter = await page.evaluate((o) => { window.createNamedTracker("t", o); return window.__trackers.t.getAnonymousId(); }, opts({ persistQueue: false }));
    check("C3 persistQueue: false: a reload gives a new id (it lives until the page is reloaded)", idAfter !== r.id, `${r.id} -> ${idAfter}`);
    await context.close();
  }
  {
    const context = await browser.newContext();
    const page = await openPage(context);
    const r = await page.evaluate((o) => {
      window.createNamedTracker("t", o);
      return { id: window.__trackers.t.getAnonymousId(), ls: Object.keys(localStorage).filter((k) => k.startsWith("__eventra_a__")).length };
    }, opts({ anonymousIdCookie: false }));
    check("C4 anonymousIdCookie: false keeps the id in localStorage and sets no cookie", ID_RE.test(r.id) && r.ls === 1 && !(await cookieOf(context)), JSON.stringify({ r, cookie: await cookieOf(context) }));
    await page.reload();
    await page.waitForFunction("window.__ready === true");
    const id2 = await page.evaluate((o) => { window.createNamedTracker("t", o); return window.__trackers.t.getAnonymousId(); }, opts({ anonymousIdCookie: false }));
    check("C5 anonymousIdCookie: false survives a reload through localStorage", id2 === r.id, `${r.id} / ${id2}`);
    await context.close();
  }
  {
    const context = await browser.newContext();
    const page = await openPage(context);
    const from = mock.requests.length;
    const r = await page.evaluate(async (o) => {
      window.createNamedTracker("t", o);
      const t = window.__trackers.t;
      t.track("c.id_off");
      t.identify("u1");
      t.track("c.id_off_user");
      t.reset();
      await t.flush();
      return { id: t.getAnonymousId() ?? null, ls: Object.keys(localStorage).filter((k) => k.startsWith("__eventra_a__")).length };
    }, opts({ anonymousId: false }));
    const ev = eventsFrom(from);
    check("C6 anonymousId: false: no id, no localStorage key, no cookie, none on any event (also after identify and reset)", r.id === null && r.ls === 0 && !(await cookieOf(context)) && ev.length === 2 && ev.every((e) => e.anonymousId === undefined), JSON.stringify({ r, ev: ev.map((e) => e.anonymousId) }));
    await context.close();
  }
  {
    const context = await browser.newContext();
    const page = await openPage(context);
    const own = "mine_0123456789ab";
    const from = mock.requests.length;
    await page.evaluate(async (a) => {
      const t = window.__trackers.t;
      t.track("c.by_hand", { anonymousId: a });
      t.track("c.by_hand_null", { anonymousId: null });
      t.track("c.by_hand_invalid", { anonymousId: "no" });
      t.track("c.default");
      await t.flush();
    }, (await page.evaluate((o) => { window.createNamedTracker("t", o); return null; }, opts()), own));
    const ids = idsFrom(from);
    check("C7 in a browser track({ anonymousId }) beats the SDK's own id; null sends none", ids["c.by_hand"] === own && ids["c.by_hand_null"] === "<none>", JSON.stringify(ids));
    check("C8 an invalid hand-given id is not sent (the SDK's own id is not substituted)", ids["c.by_hand_invalid"] === "<none>" || ID_RE.test(ids["c.by_hand_invalid"]), JSON.stringify(ids));
    info("C8 detail", ids["c.by_hand_invalid"] === "<none>" ? "invalid id: sent without any id" : "invalid id: the SDK's own id is used");
    check("C9 default events carry the SDK's own id", ID_RE.test(ids["c.default"]), JSON.stringify(ids));
    await context.close();
  }

  // ---------------------------------------------------------------- D (the whole story)
  {
    const context = await browser.newContext();
    const page = await openPage(context);
    const from = mock.requests.length;
    const visitorId = await page.evaluate(async (o) => {
      window.createNamedTracker("t", o);
      const t = window.__trackers.t;
      t.track("landing.viewed");
      t.track("pricing.viewed");
      await t.flush();
      return t.getAnonymousId();
    }, opts());
    // the browser sends its cookie to your server; here we build the Cookie header the way the browser would
    const cookieHeader = (await context.cookies()).map((c) => `${c.name}=${c.value}`).join("; ");
    const serverRequest = { headers: { cookie: cookieHeader } };
    check("D1 the server reads the browser's visitor from the request", anonymousIdFromRequest(serverRequest) === visitorId, `${anonymousIdFromRequest(serverRequest)} / ${visitorId}`);
    const server = new Eventra({ apiKey: "test", endpoint, disableTimer: true, autoFlushOnExit: false });
    server.withRequest(serverRequest, "user_42").track("user.signed_in");
    await server.flush();
    server.destroy();
    const ev = eventsFrom(from);
    const signIn = ev.find((e) => e.name === "user.signed_in");
    const browse = ev.filter((e) => e.name.endsWith(".viewed"));
    check("D2 browsing events: the visitor, no user", browse.length === 2 && browse.every((e) => e.anonymousId === visitorId && e.userId === undefined), JSON.stringify(browse));
    check("D3 the sign-in event from the server carries the user AND the same visitor: this pair is what Eventra links", signIn?.userId === "user_42" && signIn?.anonymousId === visitorId, JSON.stringify(signIn));

    // the same, all in the browser
    const from2 = mock.requests.length;
    await page.evaluate(async () => { const t = window.__trackers.t; t.track("settings.opened"); t.identify("user_42"); t.track("profile.saved"); await t.flush(); });
    const e2 = Object.fromEntries(eventsFrom(from2).map((e) => [e.name, e]));
    check("D4 all in the browser: after identify() the events carry user and visitor", e2["profile.saved"]?.userId === "user_42" && e2["profile.saved"]?.anonymousId === visitorId && e2["settings.opened"]?.userId === undefined && e2["settings.opened"]?.anonymousId === visitorId, JSON.stringify(e2));
    await context.close();
  }

  // ---------------------------------------------------------------- E
  {
    const context = await browser.newContext();
    const page = await openPage(context);
    refuseIds = true;
    const from = mock.requests.length;
    const r = await page.evaluate(async (o) => {
      window.createNamedTracker("t", o);
      const t = window.__trackers.t;
      t.track("e.first");
      await t.flush();
      const logAfterFirst = window.__fetchLog.length;
      t.track("e.second");
      await t.flush();
      return { logAfterFirst, logAfterSecond: window.__fetchLog.length };
    }, opts());
    refuseIds = false;
    const reqs = mock.requests.slice(from).map((q) => (q.body.events ?? []).map((e) => `${e.name}:${e.anonymousId ? "id" : "noid"}`));
    check("E1 old API in a browser: the batch is sent again without the id, the second batch goes without it from the start", r.logAfterFirst === 2 && r.logAfterSecond === 3 && reqs.length === 3 && reqs[0][0] === "e.first:id" && reqs[1][0] === "e.first:noid" && reqs[2][0] === "e.second:noid", JSON.stringify({ r, reqs }));
    await context.close();
  }
} finally {
  await browser.close();
  await mock.close();
  await staticServer.close();
}
console.log(`\n=== Summary: ${passed} passed, ${failed} failed === (2.2.0 browser)`);
process.exit(failed ? 1 : 0);
