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

export default {
  async fetch(request: Request, _env: unknown, ctx: { waitUntil(promise: Promise<unknown>): void }): Promise<Response> {
    try {
      tracker.track("cloudflare_request", {
        userId: "cf_user"
      });
      trackPatterns(tracker, new URL(request.url).pathname);
      // On Workers the timer starts with the first event (sdk 2.3.0), so a module-level tracker is fine. Hand the
      // flush to waitUntil so the response is not held back; it resolves with { delivered, pending } and never rejects.
      ctx.waitUntil(
        tracker.flush().then(({ delivered, pending }) => console.log(`Eventra flushed: ${delivered} delivered, ${pending} pending`))
      );

      return new Response("OK", { status: 200 });
    } catch (e) {
      return new Response("Error", { status: 500 });
    }
  }
};
