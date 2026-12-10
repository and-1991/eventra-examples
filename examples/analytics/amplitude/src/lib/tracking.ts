// Three ways a tracking function reaches the code that names the event. eventra-cli 2.7.10 and 2.7.11
// follow each of them through the amplitude sink preset.
import * as amplitude from "@amplitude/analytics-node";

export type Track = (event: string, properties?: Record<string, unknown>) => void;

// A factory that hands back a track function bound to one user.
export function makeUserTracker(userId: string) {
  return (event: string, properties?: Record<string, unknown>) => {
    amplitude.track(event, properties, { user_id: userId });
  };
}

// A factory with a declared result type: `analytics.trackEvent` is an interface member with no body,
// the CLI reads it from the object the factory returns (as in saleor-dashboard).
export interface UserAnalytics {
  trackEvent: Track;
}
export function getUserAnalytics(userId: string): UserAnalytics {
  return {
    trackEvent: (event, properties) => {
      amplitude.track(event, properties, { user_id: userId });
    },
  };
}

// A function that receives the tracker and writes the event name itself.
export function recordExport(track: Track, rows: number) {
  track("Passed Track Used", { rows });
}
