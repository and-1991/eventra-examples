import { Eventra } from "@eventra_dev/eventra-sdk";

// import.meta.env exists under Vite; the SDK smoke in tools/verify-all.sh runs this file in Node, where it does not.
const env = ((import.meta as any).env ?? {}) as Record<string, string | undefined>;

export const tracker = new Eventra({
  apiKey: env.VITE_EVENTRA_API_KEY ?? "test", // mock key for the local mock server — set VITE_EVENTRA_API_KEY
  // Optional: override the default API endpoint (useful for local development or self-hosted servers)
  endpoint: "http://localhost:4000/track",
  // SDK 2.3.0: VITE_EVENTRA_ENABLED=false makes a tracker that sends and stores nothing (development, tests, no consent).
  enabled: env.VITE_EVENTRA_ENABLED !== "false",
  // SDK 2.3.0: added to every event; a property of the event itself with the same name wins.
  defaultProperties: { example: "react" },
});

export function trackFeature(name: string, data: any = {}) {
  console.log("TRACK:", name);

  try {
    tracker.track(name, data);
  } catch (e) {
    console.error("Track error:", e);
  }
}
