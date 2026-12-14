import { Eventra } from "@eventra_dev/eventra-sdk";
import env from "#start/env";

export const tracker = new Eventra({
  apiKey: env.get("EVENTRA_API_KEY") ?? "test", // mock key for the local mock server
  endpoint: "http://localhost:4000/track",
  enabled: env.get("EVENTRA_ENABLED") !== "false",
  defaultProperties: { example: "adonisjs" },
});
