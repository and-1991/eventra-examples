import { Eventra } from "@eventra_dev/eventra-sdk";

declare const Deno: {
  env: { get(key: string): string | undefined };
  version: { deno: string };
};

// Deno has a global `window` in 1.x and a `navigator` in 2.x; the SDK does not take either for a browser,
// so the constructor works and uses the server code path (no localStorage queue).
export const tracker = new Eventra({
  apiKey: Deno.env.get("EVENTRA_API_KEY") ?? "test", // mock key for the local mock server
  endpoint: "http://localhost:4000/track",
  enabled: Deno.env.get("EVENTRA_ENABLED") !== "false",
  defaultProperties: { example: "deno", runtime: `deno ${Deno.version.deno}` },
});
