// Three ways a tracking function reaches the code that names the event. eventra-cli 2.7.10 and 2.7.11
// follow each of them through the ga4 sink preset.
import ReactGA from "react-ga4";

export type GaEvent = (action: string, params?: Record<string, unknown>) => void;

// A hook that hands back an event function.
export function useGaEvent() {
  return (action: string, params?: Record<string, unknown>) => {
    ReactGA.event(action, params);
  };
}

// A hook with a declared result type: `ga.trackEvent` is an interface member with no body,
// the CLI reads it from the object the hook returns (as in saleor-dashboard).
export interface GaAnalytics {
  trackEvent: GaEvent;
}
export function useGaAnalytics(): GaAnalytics {
  return {
    trackEvent: (action, params) => {
      ReactGA.event(action, params);
    },
  };
}

// A function that receives the tracker and writes the event name itself.
export function shareProduct({ send }: { send: GaEvent }, sku: string) {
  send("passed_event_used", { sku });
}
