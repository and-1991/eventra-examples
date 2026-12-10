import { Eventra } from "@eventra_dev/eventra-sdk";

// Server-side tracker for route handlers (lib/tracker.ts is the browser one).
export const serverTracker = new Eventra({
  apiKey: process.env.EVENTRA_API_KEY ?? "test", // mock key for the local mock server
  endpoint: process.env.EVENTRA_ENDPOINT ?? "http://localhost:4000/track",
  enabled: process.env.EVENTRA_ENABLED !== "false",
  defaultProperties: { example: "next", side: "server" },
});
