// Forms eventra-cli 2.7.12 reads through the openpanel sink preset. Each sends its own event.
import { op } from "./openpanel";
import * as PatternNames from "./pattern-names";

// A constant inside a namespace (a plain string; an object inside a namespace is not read yet).
export namespace PatternEvents {
  export const NAMESPACE = "openpanel_namespace_const_used";
}

// 1. The event name taken out of an array parameter: read at each call.
export function sendFirst([name, props]: [string, Record<string, unknown>?]) {
  void op.track(name, props);
}

// 2. An index of a rest parameter.
export const sendByIndex = (...args: string[]) => void op.track(args[0]);

type Track = (name: string, properties?: Record<string, unknown>) => void;

// 3. A function that receives the track function, called through a variable typed `any`.
function reportLater(track: Track) {
  track("openpanel_any_tracker_used", { via: "any" });
}

export function sendReleaseForms() {
  sendFirst(["openpanel_array_param_used", { via: "array pattern" }]);
  sendByIndex("openpanel_rest_index_used", "ignored");
  void op.track(PatternEvents.NAMESPACE);
  void op.track(PatternNames.IMPORT_STAR);
  const track: Track = (name, properties) => void op.track(name, properties);
  const later: any = reportLater;
  later(track);
}
