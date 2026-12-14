import { Eventra } from "@eventra_dev/eventra-sdk";

// Gatsby inlines process.env.GATSBY_* into the browser bundle.
export const tracker = new Eventra({
  apiKey: process.env.GATSBY_EVENTRA_API_KEY ?? "test", // mock key for the local mock server
  endpoint: "http://localhost:4000/track",
  enabled: process.env.GATSBY_EVENTRA_ENABLED !== "false",
  defaultProperties: { example: "gatsby" },
});

export function trackFeature(name: string, properties?: Record<string, unknown>) {
  tracker.track(name, { properties });
}
