// Tracking forms the CLI reads since 2.7.10 / 2.7.11 / 2.7.12. Each one sends a real event through the tracker.
import type { Eventra } from "@eventra_dev/eventra-sdk";
import { tracker } from "./tracker";
import * as PatternNames from "./pattern-names";

export type Capture = (name: string, props?: Record<string, unknown>) => void;

// A factory that hands back a tracking function.
function makeCapture() {
  return (name: string, props?: Record<string, unknown>) => tracker.track(name, props);
}

// A factory with a declared result type: `analytics.trackEvent` is an interface member with no body (read since 2.7.11).
interface Analytics {
  trackEvent: Capture;
}
function getAnalytics(): Analytics {
  return { trackEvent: (name, props) => tracker.track(name, props) };
}

// The name is written here; the function that sends it comes from the caller (read since 2.7.10).
function download({ capture }: { capture: Capture }) {
  capture("vanilla_passed_tracker");
}

// cli 2.7.12: a wrapper that takes its name out of an array pattern, read at each call.
function sendFirst([event, props]: [string, Record<string, unknown>?]) {
  tracker.track(event, { properties: props });
}

// cli 2.7.12: a wrapper that reads an index of its rest parameter.
const sendArgs = (...args: string[]) => tracker.track(args[0]);

// cli 2.7.12: a constant inside a namespace (a plain string; an object inside one is not read, FINDINGS #23).
namespace PatternEvents {
  export const NAMESPACE = "vanilla_namespace_const";
}

// SDK 2.3.0: typed event names. The cast keeps the one tracker; track() now takes only these names.
type PatternEvent = "vanilla_typed_event";
const typed = tracker as Eventra<PatternEvent>;

// cli 2.7.12: a tracking function handed on through a variable typed `any`.
function reportAny({ send }: { send: Capture }) {
  send("vanilla_any_tracker");
}
const viaAny: any = reportAny;

export function trackPatterns() {
  // Behind a type cast (read since 2.7.10).
  const capture = makeCapture() as Capture;
  capture("vanilla_cast_tracker");
  download({ capture });

  const analytics = getAnalytics();
  analytics.trackEvent("vanilla_hook_member");

  sendFirst(["vanilla_array_param", { via: "array pattern" }]);
  sendArgs("vanilla_args_index");
  tracker.track(PatternEvents.NAMESPACE);
  tracker.track(PatternNames.STAR);
  typed.track("vanilla_typed_event");
  viaAny({ send: capture });

  // SDK 2.3.0: replaces the defaults from the constructor for every following event.
  tracker.setDefaultProperties({ example: "vanilla", patternsRan: true });
}

// The button in index.html carries data-analytics="vanilla_attribute_click". The CLI reads that attribute in JSX
// and framework templates (sinks rule { "attribute": "data-analytics" }), not in a plain .html file, so the name
// is declared in eventra.json `dynamicEvents`. One delegated listener sends whatever the clicked element carries.
export function listenForAnalyticsAttributes() {
  document.addEventListener("click", (e) => {
    const el = (e.target as HTMLElement | null)?.closest<HTMLElement>("[data-analytics]");
    const name = el?.dataset.analytics;
    if (name) tracker.track(name);
  });
}
