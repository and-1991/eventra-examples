import { Eventra } from "@eventra_dev/eventra-sdk";
import { trackPatterns } from "./tracking";

const tracker = new Eventra({
  apiKey: (globalThis as any).process?.env?.EVENTRA_API_KEY ?? "test", // mock key for the local mock server — set EVENTRA_API_KEY (or a Workers secret)
  // Optional: override the default API endpoint (useful for local development or self-hosted servers)
  endpoint: "http://localhost:4000/track",
  // eventra-sdk 2.3.0: EVENTRA_ENABLED=false makes a tracker that sends and keeps nothing (tests, local runs).
  enabled: (globalThis as any).process?.env?.EVENTRA_ENABLED !== "false",
  // Added to every event; a property of the event itself with the same name wins.
  defaultProperties: { example: "cloudflare" },
});

console.log("Cloudflare test running...");
// setDefaultProperties() replaces the defaults given to the constructor, so the full set is passed (sdk 2.3.0).
tracker.setDefaultProperties({ example: "cloudflare", runtime: "test script" });

tracker.track("cloudflare_test", {
  userId: "cf_user"
});
trackPatterns(tracker, "/test");

setTimeout(async () => {
  tracker.track("cloudflare_after_timeout");
  // flush() resolves with what the API accepted and what is still queued (sdk 2.3.0); it never rejects.
  const { delivered, pending } = await tracker.flush();
  console.log(`Eventra flushed: ${delivered} delivered, ${pending} pending`);
}, 1000);
