import { Eventra } from "@eventra_dev/eventra-sdk";

// Qwik resumes on the client and loads this module only when a handler that uses it runs.
const env = ((import.meta as any).env ?? {}) as Record<string, string | undefined>;

export const tracker = new Eventra({
  apiKey: env.VITE_EVENTRA_API_KEY ?? "test", // mock key for the local mock server
  endpoint: "http://localhost:4000/track",
  enabled: env.VITE_EVENTRA_ENABLED !== "false",
  defaultProperties: { example: "qwik" },
});

export function trackFeature(name: string, properties?: Record<string, unknown>) {
  tracker.track(name, { properties });
}
