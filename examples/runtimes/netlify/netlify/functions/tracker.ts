import { Eventra } from "@eventra_dev/eventra-sdk";

// Netlify Functions are not auto-detected as serverless: the SDK batches on a timer,
// so every function awaits tracker.flush() (or hands it to context.waitUntil) before the response ends.
export const tracker = new Eventra({
  apiKey: process.env.EVENTRA_API_KEY ?? "test", // mock key for the local mock server
  endpoint: process.env.EVENTRA_ENDPOINT ?? "http://localhost:4000/track",
  enabled: process.env.EVENTRA_ENABLED !== "false",
  defaultProperties: { example: "netlify", context: process.env.CONTEXT },
});
