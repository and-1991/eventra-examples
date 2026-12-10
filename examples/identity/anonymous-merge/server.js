// Anonymous visitors merged into their user (SDK 2.2.0).
// The page (public/index.html) runs the SDK in the browser: every event carries an anonymous id, kept in
// localStorage and in the first-party cookie `eventra_aid`. The browser sends that cookie to this server,
// so when the visitor signs in, the server can send ONE event that carries both the user and the visitor.
import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Eventra, anonymousIdFromRequest } from "@eventra_dev/eventra-sdk";

const here = path.dirname(fileURLToPath(import.meta.url));
const tracker = new Eventra({
  apiKey: process.env.EVENTRA_API_KEY ?? "test", // mock key for the local mock server
  endpoint: process.env.EVENTRA_ENDPOINT ?? "http://localhost:4000/track",
  // eventra-sdk 2.3.0: EVENTRA_ENABLED=false makes a tracker that sends and keeps nothing (tests, local runs).
  enabled: process.env.EVENTRA_ENABLED !== "false",
  // Added to every event the server sends; a property of the event itself with the same name wins.
  defaultProperties: { example: "anonymous-merge", side: "server" },
});

const app = express();
app.use(express.json());
app.use(express.static(path.join(here, "public")));
// the SDK, served as an ES module so the page needs no bundler
app.use("/sdk", express.static(path.join(here, "node_modules/@eventra_dev/eventra-sdk/dist")));

// Sign-in: the one place the user and the visitor are both known.
app.post("/login", (req, res) => {
  const userId = String(req.body?.userId ?? "").trim();
  if (!userId) return res.status(400).json({ error: "userId is required" });
  tracker.withRequest(req, userId).track("user_signed_in", { properties: { method: "demo" } });
  res.json({ ok: true, userId, visitor: anonymousIdFromRequest(req) ?? null });
});

// A server-side action of a signed-in user: no cookie needed, withUser() is enough.
app.post("/api/checkout", (req, res) => {
  const userId = String(req.body?.userId ?? "").trim();
  tracker.withUser(userId || undefined).track("checkout_completed", { properties: { plan: "pro" } });
  res.json({ ok: true });
});

// What the server sees of the visitor, for the demo page.
app.get("/whoami", (req, res) => res.json({ visitor: anonymousIdFromRequest(req) ?? null }));

app.listen(3100, () => console.log("Anonymous-merge demo on http://localhost:3100"));
process.on("SIGINT", () => tracker.shutdown().finally(() => process.exit(0)));
