import { Eventra } from "@eventra_dev/eventra-sdk";

// `.client.ts`: Remix keeps this module out of the server bundle, so the browser tracker
// (localStorage queue, eventra_aid cookie) is only made in the browser.
export const browserTracker = new Eventra({
  apiKey: import.meta.env.VITE_EVENTRA_API_KEY ?? "test", // mock key for the local mock server
  endpoint: "http://localhost:4000/track",
  enabled: import.meta.env.VITE_EVENTRA_ENABLED !== "false",
  defaultProperties: { example: "remix", side: "client" },
});

export function trackClient(name: string, properties?: Record<string, unknown>) {
  browserTracker.track(name, { properties });
}
