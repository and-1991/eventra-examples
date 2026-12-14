// eventra-sdk 2.3.1 (published 2026-12-11 with no release note; read from the tarball diff against 2.3.0), in real
// headless Chromium. A visitor came with the defaults (a stored user, an anonymous id in localStorage and in the
// eventra_aid cookie); the site then turns an option off, for example when consent is withdrawn:
//   A  persistQueue: false removes the stored user, the stored anonymous id and the cookie
//   B  anonymousId: false removes the stored anonymous id and the cookie, and sends none
//   C  anonymousIdCookie: false removes the cookie and does not read it; the id stays in localStorage
//   D  the defaults still keep everything across a reload (no clean-up when nothing was turned off)
import { chromium } from "playwright";
import { createMockServer } from "./mock-server.mjs";
import { createStaticServer } from "./browser/static-server.mjs";

const STATIC_PORT = 4790;
const MOCK_PORT = 4789;
const BASE = `http://127.0.0.1:${STATIC_PORT}/browser/index.html`;
let passed = 0, failed = 0;
const check = (n, ok, d = "") => {
  ok ? passed++ : failed++;
  console.log(`${ok ? "PASS" : "FAIL"} ${n}${d ? " - " + d : ""}`);
};

const staticServer = createStaticServer();
await staticServer.listen(STATIC_PORT);
const mock = createMockServer(() => ({ status: 200 }));
await mock.listen(MOCK_PORT);
const endpoint = `http://127.0.0.1:${MOCK_PORT}/track`;
const eventsFrom = (from) => mock.requests.slice(from).flatMap((r) => r.body?.events ?? []);
const browser = await chromium.launch({ headless: true });
const opts = (extra = {}) => ({ endpoint, flushInterval: 600000, ...extra });
const cookieOf = async (context) => (await context.cookies()).find((c) => c.name === "eventra_aid");

async function openPage(context) {
  const page = await context.newPage();
  await page.goto(BASE);
  await page.waitForFunction("window.__ready === true");
  return page;
}
// The first visit, with the defaults: a signed-in user and an anonymous id, both stored.
async function firstVisit(context) {
  const page = await openPage(context);
  const id = await page.evaluate(async (o) => {
    window.createNamedTracker("t", o);
    const t = window.__trackers.t;
    t.identify("user_1");
    t.track("first.visit");
    await t.flush();
    return t.getAnonymousId();
  }, opts());
  return { page, id };
}
// Reloads and makes the tracker again with other options; returns what is stored afterwards.
async function nextVisit(page, extra) {
  await page.reload();
  await page.waitForFunction("window.__ready === true");
  return page.evaluate(async (o) => {
    window.createNamedTracker("t", o);
    const t = window.__trackers.t;
    const keys = Object.keys(localStorage);
    return {
      anonKeys: keys.filter((k) => k.startsWith("__eventra_a__")).length,
      userKeys: keys.filter((k) => k.startsWith("__eventra_u__")).length,
      id: t.getAnonymousId() ?? null,
      user: t.getUserId() ?? null,
      docCookie: document.cookie,
    };
  }, opts(extra));
}

try {
  // ---------------------------------------------------------------- A
  {
    const context = await browser.newContext();
    const { page, id } = await firstVisit(context);
    check("A0 the first visit stored an id and the cookie", !!id && (await cookieOf(context))?.value === id, id);
    const r = await nextVisit(page, { persistQueue: false });
    check("A1 persistQueue: false removes the stored anonymous id", r.anonKeys === 0, JSON.stringify(r));
    check("A2 persistQueue: false removes the stored user", r.userKeys === 0 && r.user === null, JSON.stringify(r));
    check("A3 persistQueue: false removes the eventra_aid cookie", !(await cookieOf(context)), JSON.stringify(await cookieOf(context)));
    check("A4 the old id is not reused (a new one lives in memory)", r.id !== id, `${id} -> ${r.id}`);
    await context.close();
  }

  // ---------------------------------------------------------------- B
  {
    const context = await browser.newContext();
    const { page } = await firstVisit(context);
    const from = mock.requests.length;
    const r = await nextVisit(page, { anonymousId: false });
    await page.evaluate(async () => { window.__trackers.t.track("b.after_off"); await window.__trackers.t.flush(); });
    check("B1 anonymousId: false removes the stored id", r.anonKeys === 0 && r.id === null, JSON.stringify(r));
    check("B2 anonymousId: false removes the cookie", !(await cookieOf(context)), JSON.stringify(await cookieOf(context)));
    const ev = eventsFrom(from);
    check("B3 no anonymous id on the next event", ev.length === 1 && ev[0].anonymousId === undefined, JSON.stringify(ev));
    check("B4 the stored user is kept (only persistQueue: false removes it)", r.user === "user_1", JSON.stringify(r));
    await context.close();
  }

  // ---------------------------------------------------------------- C
  {
    const context = await browser.newContext();
    const { page, id } = await firstVisit(context);
    const r = await nextVisit(page, { anonymousIdCookie: false });
    check("C1 anonymousIdCookie: false removes the cookie", !(await cookieOf(context)) && !/eventra_aid=/.test(r.docCookie), JSON.stringify({ cookie: await cookieOf(context), doc: r.docCookie }));
    check("C2 the id stays in localStorage and is the same visitor", r.anonKeys === 1 && r.id === id, JSON.stringify(r));

    // a cookie left by an earlier visit is not read: with localStorage empty a new id is made, not the cookie's
    const context2 = await browser.newContext();
    const first = await firstVisit(context2);
    await first.page.evaluate(() => { for (const k of Object.keys(localStorage).filter((k) => k.startsWith("__eventra_a__"))) localStorage.removeItem(k); });
    const r2 = await nextVisit(first.page, { anonymousIdCookie: false });
    check("C3 the cookie is not read: a new id instead of the cookie's", r2.id && r2.id !== first.id, `${first.id} -> ${r2.id}`);
    check("C4 ... and that cookie is removed", !(await cookieOf(context2)), JSON.stringify(await cookieOf(context2)));
    await context.close();
    await context2.close();
  }

  // ---------------------------------------------------------------- D
  {
    const context = await browser.newContext();
    const { page, id } = await firstVisit(context);
    const r = await nextVisit(page, {});
    check("D1 the defaults keep the id, the user and the cookie across a reload", r.id === id && r.user === "user_1" && r.anonKeys === 1 && (await cookieOf(context))?.value === id, JSON.stringify(r));
    await context.close();
  }
} finally {
  await browser.close();
  await mock.close();
  await staticServer.close();
}
console.log(`\n=== Summary: ${passed} passed, ${failed} failed === (2.3.1 browser)`);
process.exit(failed ? 1 : 0);
