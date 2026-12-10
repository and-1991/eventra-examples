# Eventra: anonymous visitors merged into their user

![demo](./demo.gif)
<sub>Real session on eventra-cli 2.7.12 / eventra-sdk 2.3.0: `sync`, `check`, detected events, and the sign-in event reaching the mock server with a user and a visitor.</sub>

Added for eventra-sdk 2.2.0. A visitor who browses before signing in has no `userId`, so those events used to count for nobody. With an anonymous id on every event, the first event that carries the id together with a user id tells Eventra who the visitor is.

## The story in this example

```text
 browser (page)                                   your server                     Eventra
 -------------------------------------------------------------------------------------------------
 new Eventra(...)  -> anonymous id anon_xxx
                      localStorage + cookie eventra_aid
 track("pricing_viewed")      userId -    anon_xxx   ------------------------------------>
 track("docs_opened")         userId -    anon_xxx   ------------------------------------>
 click "Sign in"  ----- POST /login (cookie travels with the request) ---->
                                          withRequest(req, "user_42").track("user_signed_in")
                                                     userId user_42  anon_xxx ----------->  link made:
                                                                                            anon_xxx = user_42
 identify("user_42"); track("dashboard_opened")
                              userId user_42  anon_xxx   ------------------------------------>
```

Counted for `user_42` once the project has "Count visitors who have not signed in" turned on (owner only, off by default): `pricing_viewed` and `docs_opened` as well.

## Run

```bash
pnpm dev:anonymous        # mock ingest on :4000 plus this app on http://localhost:3100
```

Open the page, click View pricing, Open docs, Sign in. The mock server prints each batch (`TRACK HIT`); look for the same `anonymousId` on the browsing events and on `user_signed_in`.

## What each piece does

| Piece | Code | Notes |
|---|---|---|
| Visitor id in the browser | `new Eventra(...)` | automatic (`anonymousId: true` is the default); `getAnonymousId()` returns it |
| Cookie for your server | `eventra_aid`, a year, `SameSite=Lax` | only while `persistQueue` is on; `anonymousIdCookie: false` keeps it out |
| Server names the visitor | `tracker.withRequest(req, userId).track(...)` in `server.js` | reads the cookie from a Node/Express request, a Fetch `Request` or `Headers`, or the `Cookie` text |
| Server without a cookie | `tracker.withUser(userId).track(...)` | fine for actions of a signed-in user |
| Sign-out | `tracker.reset()` | also makes a new visitor id, so the next person is not counted for the user who left |

## Tracker options (eventra-sdk 2.3.0)

The server's tracker in `server.js` is made with `enabled: process.env.EVENTRA_ENABLED !== "false"` (`EVENTRA_ENABLED=false` sends and keeps nothing) and `defaultProperties: { example: "anonymous-merge", side: "server" }`, added to every event it sends (`user_signed_in` arrives with `example`, `side` and its own `method`).

## Not covered, or different from what you might expect

- Nothing moves on its own: counting anonymous visitors is off per project until the owner turns it on, and an SDK older than 2.2.0 sends no id.
- `eventra sync` finds `checkout_completed` and `user_signed_in` (the `withUser()` and `withRequest()` calls). `withRequest()` needs eventra-cli 2.7.5 or newer: 2.7.4 missed it without a message ([FINDINGS #17](../../../docs/FINDINGS.md)). The browser events live in an inline page script, which the CLI does not scan.
- In Next.js 15 and later `cookies()` returns a Promise: write `tracker.withRequest(await cookies(), userId)`. Without `await` the visitor is not read. The bare store is read since eventra-sdk 2.2.5; 2.2.0 returned `undefined` ([FINDINGS #16](../../../docs/FINDINGS.md)). Since eventra-sdk 2.2.3 a Promise passed by mistake (`withRequest(cookies())`) also prints one warning per process that says to `await cookies()`; the visitor is still not read. The live check is the vercel example ([`examples/runtimes/vercel`](../../runtimes/vercel)).
- Safari limits storage written by script to 7 days; a cookie set by your own server would last longer (listed upstream as a follow-up).
- Consent: the id is a persistent identifier on the visitor's device. Where the law needs consent first, create the tracker afterwards, or use `persistQueue: false`, `anonymousIdCookie: false` or `anonymousId: false`.
- Real behaviour of every point above is asserted in `tools/sdk-feature-tests/run-2.2.0.mjs` and `browser-run-2.2.0.mjs`.
