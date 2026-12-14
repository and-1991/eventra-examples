import { Eventra } from "@eventra_dev/eventra-sdk";

// One tracker for the whole monorepo, built once in a shared package.
export const tracker = new Eventra({
  apiKey: process.env.EVENTRA_API_KEY ?? "test", // mock key for the local mock server
  endpoint: "http://localhost:4000/track",
  enabled: process.env.EVENTRA_ENABLED !== "false",
  defaultProperties: { example: "monorepo" },
});

// A wrapper exported from the package: each app writes the name at its own call.
export function trackFeature(name: string, userId: string, properties?: Record<string, unknown>) {
  tracker.track(name, { userId, properties });
}
