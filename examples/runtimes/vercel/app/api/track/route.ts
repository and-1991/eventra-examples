import { Eventra } from "@eventra_dev/eventra-sdk";
import { cookies } from "next/headers";
import { trackPatterns } from "../../../lib/tracking";

export const runtime = "edge";

const tracker = new Eventra({
  apiKey: process.env.EVENTRA_API_KEY ?? "test", // mock key for the local mock server — set EVENTRA_API_KEY
  // Optional: override the default API endpoint (useful for local development or self-hosted servers)
  endpoint: "http://localhost:4000/track",
  // eventra-sdk 2.3.0: EVENTRA_ENABLED=false makes a tracker that sends and keeps nothing (tests, local runs).
  enabled: process.env.EVENTRA_ENABLED !== "false",
  // Added to every event; a property of the event itself with the same name wins.
  defaultProperties: { example: "vercel" },
});

export async function GET(request: Request) {
  try {
    tracker.track("vercel_request", {
      properties: { path: new URL(request.url).pathname }
    })
  } catch {}

  tracker.track("vercel_api_hit")

  trackPatterns(tracker, new URL(request.url).pathname)

  // Next.js 15: cookies() returns a Promise and must be awaited. The SDK reads the visitor's anonymous id
  // (cookie eventra_aid) from the awaited store; given the Promise itself it reads nothing and, since
  // eventra-sdk 2.2.3, warns once per process.
  tracker.withRequest(await cookies(), "vercel_user").track("vercel_with_request")

  // On Vercel the function can be frozen once it returns: flush before the response (or hand it to waitUntil from
  // @vercel/functions). flush() resolves with { delivered, pending } and never rejects (sdk 2.3.0).
  const { delivered, pending } = await tracker.flush()

  return new Response(JSON.stringify({ ok: true, delivered, pending }), {
    headers: { "content-type": "application/json" }
  });
}
