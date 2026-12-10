// Forms eventra-cli 2.7.12 reads through the amplitude sink preset. Each sends its own event.
import * as amplitude from "@amplitude/analytics-node";
import * as PatternNames from "./pattern-names";
import type { Track } from "./tracking";

// A constant inside a namespace (a plain string; an object inside a namespace is not read yet).
export namespace PatternEvents {
  export const NAMESPACE = "Namespace Const Used";
}

// 1. The event name taken out of an array parameter: read at each call.
export function sendFirst([event, props]: [string, Record<string, unknown>?], userId: string) {
  amplitude.track(event, props, { user_id: userId });
}

// 2. An index of a rest parameter (the user id first, the event name second).
export const sendByIndex = (...args: string[]) => amplitude.track(args[1], undefined, { user_id: args[0] });

// 3. A function that receives the track function, called through a variable typed `any`.
function reportLater(track: Track) {
  track("Any Tracker Used", { via: "any" });
}

export function sendReleaseForms(userId: string) {
  sendFirst(["Array Param Used", { via: "array pattern" }], userId);
  sendByIndex(userId, "Rest Index Used");
  amplitude.track(PatternEvents.NAMESPACE, undefined, { user_id: userId });
  amplitude.track(PatternNames.IMPORT_STAR, undefined, { user_id: userId });
  const track: Track = (event, properties) => void amplitude.track(event, properties, { user_id: userId });
  const later: any = reportLater;
  later(track);
}
