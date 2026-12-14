// Plain JavaScript (no TypeScript, no build step): the CLI reads .js files the same way.
import { Eventra } from "@eventra_dev/eventra-sdk";

const tracker = new Eventra({
  apiKey: process.env.EVENTRA_API_KEY ?? "test",
  endpoint: process.env.EVENTRA_TRACK_ENDPOINT ?? "http://localhost:4000/track",
  defaultProperties: { example: "package-managers", pm: process.env.PM ?? "unknown" },
});

tracker.track("pm_installed_and_ran", { userId: "pm_user" });
const { delivered, pending } = await tracker.flush();
console.log(`Eventra flushed: ${delivered} delivered, ${pending} pending`);
