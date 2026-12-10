// Forms eventra-cli 2.7.12 reads through the segment sink preset. Each sends its own event.
import { analytics } from "./analytics";
import * as PatternNames from "./pattern-names";
import type { Track } from "./tracking";

// A constant inside a namespace (a plain string; an object inside a namespace is not read yet).
export namespace PatternEvents {
  export const NAMESPACE = "Namespace Const Used";
}

// 1. The event name taken out of an array parameter: read at each call.
export function sendFirst([event, props]: [string, Record<string, unknown>?]) {
  void analytics.track(event, props);
}

// 2. An index of a rest parameter.
export const sendByIndex = (...args: string[]) => void analytics.track(args[0]);

// 3. A function that receives the track function, called through a variable typed `any`.
function reportLater(track: Track) {
  track("Any Tracker Used", { via: "any" });
}

export function sendReleaseForms() {
  sendFirst(["Array Param Used", { via: "array pattern" }]);
  sendByIndex("Rest Index Used", "ignored");
  void analytics.track(PatternEvents.NAMESPACE);
  void analytics.track(PatternNames.IMPORT_STAR);
  const track: Track = (event, properties) => void analytics.track(event, properties);
  const later: any = reportLater;
  later(track);
}
