import { Eventra } from "@eventra_dev/eventra-sdk";

// `.server.ts`: never shipped to the browser, so a server-only key is safe here.
export const serverTracker = new Eventra({
  apiKey: process.env.EVENTRA_API_KEY ?? "test", // mock key for the local mock server
  endpoint: "http://localhost:4000/track",
  enabled: process.env.EVENTRA_ENABLED !== "false",
  defaultProperties: { example: "remix", side: "server" },
});
