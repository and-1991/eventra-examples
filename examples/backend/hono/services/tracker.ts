import { Eventra } from "@eventra_dev/eventra-sdk";

export const tracker = new Eventra({
  apiKey: process.env.EVENTRA_API_KEY ?? "test", // mock key for the local mock server — set EVENTRA_API_KEY
  // Optional: override the default API endpoint (useful for local development or self-hosted servers)
  endpoint: "http://localhost:4000/track",
  // eventra-sdk 2.3.0: EVENTRA_ENABLED=false makes a tracker that sends and keeps nothing (tests, local runs).
  enabled: process.env.EVENTRA_ENABLED !== "false",
  // Added to every event; a property of the event itself with the same name wins.
  defaultProperties: { example: "hono" },
});

export function trackFeature(name: string, data: any = {}) {
  try {
    tracker.track(name, data);
  } catch {}
}
