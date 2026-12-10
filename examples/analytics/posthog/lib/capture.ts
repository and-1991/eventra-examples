"use client";

// Three ways a tracking function reaches the code that names the event. eventra-cli 2.7.10 and 2.7.11
// follow each of them through the posthog sink preset.
import { usePostHog } from "posthog-js/react";

export type Capture = (event: string, properties?: Record<string, unknown>) => void;

// A hook that hands back a capture function.
export function usePostHogCapture() {
  const posthog = usePostHog();
  return (event: string, properties?: Record<string, unknown>) => {
    posthog.capture(event, properties);
  };
}

// A hook with a declared result type: `analytics.trackEvent` is an interface member with no body,
// the CLI reads it from the object the hook returns (as in saleor-dashboard).
export interface Analytics {
  trackEvent: Capture;
}
export function useAnalytics(): Analytics {
  const posthog = usePostHog();
  return {
    trackEvent: (event, properties) => {
      posthog.capture(event, properties);
    },
  };
}

// A function that receives the tracker and writes the event name itself.
export function handleMetric(capture: Capture, size: number) {
  capture("passed_capture_used", { size });
}
