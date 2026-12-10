import type { Eventra } from "@eventra_dev/eventra-sdk";
import { tracker } from "./events";

// Shapes the CLI follows since 2.7.10 / 2.7.11 / 2.7.12. The event names are written in app.component.ts.

/** A hand-written function type for a tracking function. */
export type Capture = (name: string, props?: Record<string, unknown>) => void;

/** Hands back a tracking function. */
export function makeCapture() {
  return (name: string, props?: Record<string, unknown>) => tracker.track(name, props);
}

/** Receives a tracking function and writes the name itself (cli 2.7.10: a tracker handed to another function). */
export function reportMetric(capture: Capture, size: number) {
  capture("angular_passed_tracker", { size });
}

/** A declared result type (cli 2.7.11: the member is read from the object the call returns). */
export interface Analytics {
  trackEvent: Capture;
}
export function useAnalytics(): Analytics {
  return { trackEvent: (name, props) => tracker.track(name, props) };
}

/** cli 2.7.12: a wrapper that takes its name out of an array pattern, read at each call. */
export function sendFirst([event, props]: [string, Record<string, unknown>?]) {
  tracker.track(event, { properties: props });
}

/** cli 2.7.12: a wrapper that reads an index of its rest parameter. */
export const sendArgs = (...args: string[]) => tracker.track(args[0]);

/** cli 2.7.12: a tracking function handed on through a variable typed `any` (see app.component.ts). */
export function reportAny({ send }: { send: Capture }) {
  send("angular_any_tracker");
}

/** SDK 2.3.0: typed event names. The cast keeps the one tracker; track() now takes only these names. */
export type PatternEvent = "angular_typed_event";
export const typed = tracker as Eventra<PatternEvent>;

/**
 * cli 2.7.12 sinks rule { "attribute": "data-analytics" }: the attribute in the template is an event name.
 * One delegated listener sends whatever the clicked element carries.
 */
export function listenForAnalyticsAttributes() {
  document.addEventListener("click", (e) => {
    const el = (e.target as HTMLElement | null)?.closest<HTMLElement>("[data-analytics]");
    const name = el?.dataset["analytics"];
    if (name) tracker.track(name);
  });
}
