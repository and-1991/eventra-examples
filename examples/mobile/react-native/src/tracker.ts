import { Eventra } from "@eventra_dev/eventra-sdk";

// React Native: the SDK sees navigator.product === "ReactNative". It is a single-user app like a browser, so
// identify() works, but the queue and the anonymous id live in memory (no localStorage, no cookie).
// On Android the emulator reaches the host's mock server at 10.0.2.2; set EXPO_PUBLIC_EVENTRA_ENDPOINT for a device.
export const tracker = new Eventra({
  apiKey: process.env.EXPO_PUBLIC_EVENTRA_API_KEY ?? "test", // mock key for the local mock server
  endpoint: process.env.EXPO_PUBLIC_EVENTRA_ENDPOINT ?? "http://localhost:4000/track",
  enabled: process.env.EXPO_PUBLIC_EVENTRA_ENABLED !== "false",
  defaultProperties: { example: "react-native" },
});

export function trackFeature(name: string, properties?: Record<string, unknown>) {
  tracker.track(name, { properties });
}

// Call after sign-in; every following track() carries the user.
export function signIn(userId: string) {
  tracker.identify(userId);
  trackFeature("rn_signed_in");
}

// Call on sign-out; a new anonymous id is made.
export function signOut() {
  trackFeature("rn_signed_out");
  tracker.reset();
}
