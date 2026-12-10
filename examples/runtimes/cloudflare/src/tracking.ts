// Ways a tracking function reaches the code that names the event. eventra-cli 2.7.10, 2.7.11 and 2.7.12
// follow each of them to the SDK's track().
import type { Eventra } from "@eventra_dev/eventra-sdk";
import * as PatternNames from "./pattern-events";

export type Track = (name: string, properties?: Record<string, unknown>) => void;

// A factory that hands back a track function.
export function makeTrack(tracker: Eventra) {
  return (name: string, properties?: Record<string, unknown>) => {
    tracker.track(name, { properties });
  };
}

// A factory with a declared result type: `analytics.trackEvent` is an interface member with no body,
// the CLI reads it from the object the factory returns (as in saleor-dashboard).
export interface RequestAnalytics {
  trackEvent: Track;
}
export function getRequestAnalytics(tracker: Eventra): RequestAnalytics {
  return {
    trackEvent: (name, properties) => {
      tracker.track(name, { properties });
    },
  };
}

// A function that receives the tracker and writes the event name itself.
export function recordRequest(track: Track, path: string) {
  track("cloudflare_passed_tracker", { path });
}

// The forms below are read since eventra-cli 2.7.12; the typed tracker needs eventra-sdk 2.3.0.

// 4. Typed event names (sdk 2.3.0): a tracker typed with a union of names takes only those, so a typo is a
//    compile error. The one tracker of the app is cast, not a second one made; the CLI follows the cast.
type PatternEvent = "cloudflare_typed_event";
function typedTracker(tracker: Eventra) {
  return tracker as Eventra<PatternEvent>;
}

// 5. A name taken out of an array parameter: the CLI reads it at each call.
function sendFirst(tracker: Eventra, [event, properties]: [string, Record<string, unknown>?]) {
  tracker.track(event, { properties });
}

// 6. An index of a rest parameter: args[0] is the first argument of each call.
function sendArgs(tracker: Eventra, ...args: string[]) {
  tracker.track(args[0], { properties: { argCount: args.length } });
}

// 7. A constant inside a namespace (a nested namespace and an enum in one work too), and a module imported as
//    `import * as PatternNames`. A plain string constant is read; an object kept in one
//    (`PatternEvents.Names.checkout`) is not yet, and is listed as a dynamic name.
namespace PatternEvents {
  export const NAMESPACE = "cloudflare_namespace_const";
}

// 8. A tracking function handed on through a variable typed `any`.
function reportThroughAny(send: Track) {
  send("cloudflare_any_tracker", { via: "any" });
}

export function trackPatterns(tracker: Eventra, path: string) {
  // behind a type cast (2.7.10)
  const track = makeTrack(tracker) as Track;
  track("cloudflare_cast_tracker", { path });
  // handed to another function that names the event (2.7.10)
  recordRequest(track, path);
  // a member of the factory's result, typed by the interface (2.7.11)
  const analytics = getRequestAnalytics(tracker);
  analytics.trackEvent("cloudflare_hook_member", { path });
  typedTracker(tracker).track("cloudflare_typed_event", { properties: { via: "typed tracker" } });
  sendFirst(tracker, ["cloudflare_array_param", { via: "array parameter" }]);
  sendArgs(tracker, "cloudflare_args_index", "second argument");
  tracker.track(PatternEvents.NAMESPACE, { properties: { via: "namespace" } });
  tracker.track(PatternNames.STAR, { properties: { via: "import * as" } });
  const viaAny: any = reportThroughAny;
  viaAny(track);
}
