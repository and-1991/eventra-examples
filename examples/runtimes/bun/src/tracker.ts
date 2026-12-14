import { Eventra } from "@eventra_dev/eventra-sdk";

// Bun.env and process.env are the same object; Bun.version tells the runtime apart in the dashboard.
export const tracker = new Eventra({
  apiKey: Bun.env.EVENTRA_API_KEY ?? "test", // mock key for the local mock server
  endpoint: "http://localhost:4000/track",
  enabled: Bun.env.EVENTRA_ENABLED !== "false",
  defaultProperties: { example: "bun", runtime: `bun ${Bun.version}` },
});
