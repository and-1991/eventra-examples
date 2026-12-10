"use client";

// Tracking forms the CLI reads since 2.7.10 / 2.7.11 / 2.7.12. Each one sends a real event through the tracker.
import { useEffect } from "react";
import type { Eventra } from "@eventra_dev/eventra-sdk";
import { tracker } from "./tracker";
import * as PatternNames from "./pattern-names";

export type Capture = (name: string, props?: Record<string, unknown>) => void;

// A hook that hands back a tracking function.
function useCapture() {
  return (name: string, props?: Record<string, unknown>) => tracker.track(name, props);
}

// A hook with a declared result type: `analytics.trackEvent` is an interface member with no body (read since 2.7.11).
interface Analytics {
  trackEvent: Capture;
}
function useAnalytics(): Analytics {
  return { trackEvent: (name, props) => tracker.track(name, props) };
}

// The name is written here; the function that sends it comes from the caller (read since 2.7.10).
function reportMetric(capture: Capture, size: number) {
  capture("next_passed_tracker", { size });
}

// cli 2.7.12: a wrapper that takes its name out of an array pattern, read at each call.
function sendFirst([event, props]: [string, Record<string, unknown>?]) {
  tracker.track(event, { properties: props });
}

// cli 2.7.12: a wrapper that reads an index of its rest parameter.
const sendArgs = (...args: string[]) => tracker.track(args[0]);

// cli 2.7.12: a constant inside a namespace (a plain string; an object inside one is not read, FINDINGS #23).
namespace PatternEvents {
  export const NAMESPACE = "next_namespace_const";
}

// SDK 2.3.0: typed event names. The cast keeps the one tracker; track() now takes only these names.
type PatternEvent = "next_typed_event";
const typed = tracker as Eventra<PatternEvent>;

// cli 2.7.12: a tracking function handed on through a variable typed `any`.
function reportAny({ send }: { send: Capture }) {
  send("next_any_tracker");
}
const viaAny: any = reportAny;

// cli 2.7.12 sinks rule { "attribute": "data-analytics" }: the attribute in JSX is an event name.
// One delegated listener sends whatever the clicked element carries.
function onAnalyticsClick(e: MouseEvent) {
  const el = (e.target as HTMLElement | null)?.closest<HTMLElement>("[data-analytics]");
  const name = el?.dataset.analytics;
  if (name) tracker.track(name);
}

// A child that calls a callback prop with its own tracker (read since 2.7.10).
function Child({ onOpen }: { onOpen: (capture: Capture) => void }) {
  const capture = useCapture();
  useEffect(() => {
    onOpen(capture);
  }, []);
  return null;
}

export function Patterns() {
  // Behind a type cast (read since 2.7.10).
  const capture = useCapture() as Capture;
  const analytics = useAnalytics();

  useEffect(() => {
    capture("next_cast_tracker");
    reportMetric(capture, 5);
    analytics.trackEvent("next_hook_member");

    sendFirst(["next_array_param", { via: "array pattern" }]);
    sendArgs("next_args_index");
    tracker.track(PatternEvents.NAMESPACE);
    tracker.track(PatternNames.STAR);
    typed.track("next_typed_event");
    viaAny({ send: capture });

    // SDK 2.3.0: replaces the defaults from the constructor for every following event.
    tracker.setDefaultProperties({ example: "next", patternsMounted: true });

    document.addEventListener("click", onAnalyticsClick);
    return () => document.removeEventListener("click", onAnalyticsClick);
  }, []);

  return (
    <>
      <Child onOpen={(c) => c("next_callback_prop")} />
      <button data-analytics="next_attribute_click">data-analytics attribute</button>
    </>
  );
}
