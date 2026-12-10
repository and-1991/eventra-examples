import type { Eventra } from "@eventra_dev/eventra-sdk";
import { trackFeature, tracker } from "./tracker";
import * as PatternNames from "./pattern-events";

// Shapes the CLI follows since 2.7.10 / 2.7.11 / 2.7.12. The event names are written in App.svelte and TrackedName.svelte.

/** A hand-written function type for a tracking function. */
export type Capture = (name: string, props?: Record<string, unknown>) => void;

/** Hands back a tracking function. */
export function makeCapture() {
  return (name: string, props?: Record<string, unknown>) => trackFeature(name, props);
}

/** Receives a tracking function and writes the name itself (cli 2.7.10: a tracker handed to another function). */
export function reportMetric(capture: Capture, size: number) {
  capture("svelte_passed_tracker", { size });
}

/** A declared result type (cli 2.7.11: the member is read from the object the call returns). */
export interface Analytics {
  trackEvent: Capture;
}
export function useAnalytics(): Analytics {
  return { trackEvent: (name, props) => trackFeature(name, props) };
}

// --- CLI 2.7.12 and SDK 2.3.0 ---

// Typed event names (SDK 2.3.0): `typed.track()` accepts only the names of PatternEvent. Same instance, only the type differs.
type PatternEvent = "svelte_typed_event";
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
  export const NAMESPACE = "svelte_namespace_const";
}

function reportAny(capture: Capture) {
  capture("svelte_any_tracker");
}

export function runNewPatterns(capture: Capture) {
  typed.track("svelte_typed_event");
  sendFirst(["svelte_array_param", { via: "array pattern" }]);
  sendArgs("svelte_args_index");
  tracker.track(PatternEvents.NAMESPACE);
  tracker.track(PatternNames.STAR);
  // A tracker handed on through a variable typed `any` (CLI 2.7.12).
  const viaAny: any = reportAny;
  viaAny(capture);
}
