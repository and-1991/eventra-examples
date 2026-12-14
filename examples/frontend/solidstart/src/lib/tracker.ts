import { Eventra } from "@eventra_dev/eventra-sdk";

// One module for both sides: in the browser the SDK keeps its queue in localStorage, during SSR and in
// server functions it runs the Node code path. import.meta.env is Vite's; Node (the verify smoke) has none.
const env = ((import.meta as any).env ?? {}) as Record<string, string | undefined>;

export const tracker = new Eventra({
  apiKey: env.VITE_EVENTRA_API_KEY ?? "test", // mock key for the local mock server
  endpoint: "http://localhost:4000/track",
  enabled: env.VITE_EVENTRA_ENABLED !== "false",
  defaultProperties: { example: "solidstart" },
});

export function trackFeature(name: string, properties?: Record<string, unknown>) {
  tracker.track(name, { properties });
}
