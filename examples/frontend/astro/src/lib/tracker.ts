import { Eventra } from "@eventra_dev/eventra-sdk";

// import.meta.env is undefined when this module runs in plain Node (tools/verify-all.sh imports it with tsx).
const env = ((import.meta as any).env ?? {}) as Record<string, string | undefined>;

export const tracker = new Eventra({
  apiKey: env.PUBLIC_EVENTRA_API_KEY ?? "test", // mock key for the local mock server — set PUBLIC_EVENTRA_API_KEY
  // Optional: override the default API endpoint (useful for local development or self-hosted servers)
  endpoint: "http://localhost:4000/track",
  // SDK 2.3.0: PUBLIC_EVENTRA_ENABLED=false makes a tracker that sends and stores nothing; tracking is on by default.
  enabled: env.PUBLIC_EVENTRA_ENABLED !== "false",
  // SDK 2.3.0: sent with every event; a property of the event itself wins.
  defaultProperties: { example: "astro" },
});

export function trackFeature(name: string, data: Record<string, unknown> = {}) {
  console.log("name", name)
  try {
    tracker.track(name, { properties: data });
  } catch (e) {
    console.error("Track error:", e);
  }
}
