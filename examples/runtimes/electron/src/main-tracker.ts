import { Eventra } from "@eventra_dev/eventra-sdk";

// Main process: Node.js. The SDK uses its Node code path (memory queue, flush on exit).
export const mainTracker = new Eventra({
  apiKey: process.env.EVENTRA_API_KEY ?? "test", // mock key for the local mock server
  endpoint: "http://localhost:4000/track",
  enabled: process.env.EVENTRA_ENABLED !== "false",
  defaultProperties: { example: "electron", process: "main", platform: process.platform },
});
