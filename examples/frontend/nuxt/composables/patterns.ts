// Tracking forms the CLI reads since 2.7.10 / 2.7.11 / 2.7.12. Each one sends a real event through the tracker.
import type { Eventra } from "@eventra_dev/eventra-sdk";
import { trackFeature, tracker } from "../utils/tracker";
import * as PatternNames from "./pattern-events";

export type Capture = (name: string, props?: Record<string, unknown>) => void;

// A composable that hands back a tracking function.
export function useCapture() {
  return (name: string, props?: Record<string, unknown>) => trackFeature(name, props);
}

// A composable with a declared result type: `analytics.trackEvent` is an interface member with no body (read since 2.7.11).
export interface Analytics {
  trackEvent: Capture;
}
export function useAnalytics(): Analytics {
  return { trackEvent: (name, props) => trackFeature(name, props) };
}

// The name is written here; the function that sends it comes from the caller (read since 2.7.10).
export function reportMetric(capture: Capture, size: number) {
  capture("nuxt_passed_tracker", { size });
}

// --- CLI 2.7.12 and SDK 2.3.0 ---

// Typed event names (SDK 2.3.0): `typed.track()` accepts only the names of PatternEvent. Same instance, only the type differs.
type PatternEvent = "nuxt_typed_event";
const typed = tracker as Eventra<PatternEvent>;

// A wrapper that takes the name out of an array pattern: read at each call (CLI 2.7.12).
function sendFirst([event, props]: [string, Record<string, unknown>?]) {
  tracker.track(event, { properties: props });
}

// A wrapper that reads the name by index from a rest parameter (CLI 2.7.12).
function sendArgs(...args: string[]) {
  tracker.track(args[0]);
}

// A constant inside a namespace (CLI 2.7.12).
namespace PatternEvents {
  export const NAMESPACE = "nuxt_namespace_const";
}

function reportAny(capture: Capture) {
  capture("nuxt_any_tracker");
}

export function runNewPatterns(capture: Capture) {
  typed.track("nuxt_typed_event");
  sendFirst(["nuxt_array_param", { via: "array pattern" }]);
  sendArgs("nuxt_args_index");
  tracker.track(PatternEvents.NAMESPACE);
  tracker.track(PatternNames.STAR);
  // A tracker handed on through a variable typed `any` (CLI 2.7.12).
  const viaAny: any = reportAny;
  viaAny(capture);
}
