"use client";

import { Eventra } from "@eventra_dev/eventra-sdk";

// SDK 2.3.0 README: keep the one tracker on globalThis, so a hot reload of this module does not make a second one
// with its own timer.
const g = globalThis as typeof globalThis & { __eventra?: Eventra };

export const tracker = (g.__eventra ??= new Eventra({
  apiKey: process.env.NEXT_PUBLIC_EVENTRA_API_KEY ?? "test", // mock key for the local mock server — set NEXT_PUBLIC_EVENTRA_API_KEY
  // Optional: override the default API endpoint (useful for local development or self-hosted servers)
  endpoint: "http://localhost:4000/track",
  // SDK 2.3.0: NEXT_PUBLIC_EVENTRA_ENABLED=false makes a tracker that sends and stores nothing.
  enabled: process.env.NEXT_PUBLIC_EVENTRA_ENABLED !== "false",
  // SDK 2.3.0: added to every event; a property of the event itself with the same name wins.
  defaultProperties: { example: "next" },
}));

export function trackFeature(name: string, data: any = {}) {
  try {
    tracker.track(name, data);
  } catch (e) {
    console.error("Track error:", e);
  }
}
