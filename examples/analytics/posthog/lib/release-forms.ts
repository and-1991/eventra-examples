"use client";

// Forms eventra-cli 2.7.12 reads through the posthog sink preset. Each sends its own event.
import posthog from "posthog-js";
import * as PatternNames from "./pattern-names";
import type { Capture } from "./capture";

// A constant inside a namespace (a plain string; an object inside a namespace is not read yet).
export namespace PatternEvents {
  export const NAMESPACE = "namespace_const_used";
}

// 1. The event name taken out of an array parameter: read at each call.
export function sendFirst([event, props]: [string, Record<string, unknown>?]) {
  posthog.capture(event, props);
}

// 2. An index of a rest parameter.
export const sendByIndex = (...args: string[]) => posthog.capture(args[0]);

// 3. A function that receives the capture function, called through a variable typed `any`.
function reportLater(capture: Capture) {
  capture("any_tracker_used", { via: "any" });
}

export function sendReleaseForms() {
  sendFirst(["array_param_used", { via: "array pattern" }]);
  sendByIndex("rest_index_used", "ignored");
  posthog.capture(PatternEvents.NAMESPACE);
  posthog.capture(PatternNames.IMPORT_STAR);
  const capture: Capture = (event, properties) => posthog.capture(event, properties);
  const later: any = reportLater;
  later(capture);
}
