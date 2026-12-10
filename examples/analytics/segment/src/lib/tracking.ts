// Three ways a tracking function reaches the code that names the event. eventra-cli 2.7.10 and 2.7.11
// follow each of them through the segment sink preset.
import { analytics } from "./analytics";

export type Track = (event: string, properties?: Record<string, unknown>) => void;

// A hook that hands back a track function.
export function useSegmentTrack() {
  return (event: string, properties?: Record<string, unknown>) => {
    void analytics.track(event, properties);
  };
}

// A hook with a declared result type: `segment.trackEvent` is an interface member with no body,
// the CLI reads it from the object the hook returns (as in saleor-dashboard).
export interface SegmentAnalytics {
  trackEvent: Track;
}
export function useSegmentAnalytics(): SegmentAnalytics {
  return {
    trackEvent: (event, properties) => {
      void analytics.track(event, properties);
    },
  };
}

// A function that receives the tracker and writes the event name itself.
export function reportUpload({ track }: { track: Track }, files: number) {
  track("Passed Track Used", { files });
}
