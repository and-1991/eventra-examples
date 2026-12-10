// Forms eventra-cli 2.7.12 reads through the ga4 sink preset. Each sends its own event.
import ReactGA from "react-ga4";
import * as PatternNames from "./pattern-names";
import type { GaEvent } from "./tracking";

// A constant inside a namespace (a plain string; an object inside a namespace is not read yet).
export namespace PatternEvents {
  export const NAMESPACE = "namespace_const_used";
}

// 1. The event name taken out of an array parameter: read at each call.
export function sendFirst([action, params]: [string, Record<string, unknown>?]) {
  ReactGA.event(action, params);
}

// 2. An index of a rest parameter.
export const sendByIndex = (...args: string[]) => ReactGA.event(args[0]);

// 3. A function that receives the event function, called through a variable typed `any`.
function reportLater(send: GaEvent) {
  send("any_tracker_used", { via: "any" });
}

export function sendReleaseForms() {
  sendFirst(["array_param_used", { via: "array pattern" }]);
  sendByIndex("rest_index_used", "ignored");
  ReactGA.event(PatternEvents.NAMESPACE);
  ReactGA.event(PatternNames.IMPORT_STAR);
  const send: GaEvent = (action, params) => ReactGA.event(action, params);
  const later: any = reportLater;
  later(send);
}
