import { Eventra } from "@eventra_dev/eventra-sdk";

// SDK 2.3.0: set to false (for example from an Angular environment file) for a tracker that sends and stores
// nothing: development, tests, or before consent.
export const EVENTRA_ENABLED = true;

export const tracker = new Eventra({
  apiKey: "test", // mock key for the local mock server — replace with your key / inject at build time
  endpoint: "http://localhost:4000/track",
  enabled: EVENTRA_ENABLED,
  // SDK 2.3.0: added to every event; a property of the event itself with the same name wins.
  defaultProperties: { example: "angular" },
});

export function trackAngularPageView() {
  tracker.track("angular_page_view");
}

export function trackAngularClick() {
  tracker.track("angular_click");
}
