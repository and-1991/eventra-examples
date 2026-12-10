// Ways of handing a tracking function around that eventra-cli reads since 2.7.10, 2.7.11 and 2.7.12.
// Each sends its own event, so you can see it in the mock server and in eventra.json after `eventra sync`.
import { Injectable } from "@nestjs/common";
import type { Eventra } from "@eventra_dev/eventra-sdk";
import { TrackerService } from "./tracker.service";
import * as PatternNames from "./pattern-events";

export type Send = (name: string, props?: Record<string, unknown>) => void;

export interface Analytics {
  trackEvent: Send;
}

// 2. A tracking function handed to another function that writes the name itself (cli 2.7.10).
//    Works as a plain argument, as `{ send }` / `{ send: s }` and as `options.send(...)`.
function reportPatterns({ send }: { send: Send }) {
  send("nestjs_passed_tracker", { via: "argument" });
}

// The forms below are read since eventra-cli 2.7.12; the typed tracker needs eventra-sdk 2.3.0.

// 4. Typed event names (sdk 2.3.0): a tracker typed with a union of names takes only those, so a typo is a
//    compile error. The one tracker of the app is cast, not a second one made; the CLI follows the cast.
type PatternEvent = "nestjs_typed_event";
function typedTracker(tracker: Eventra) {
  return tracker as Eventra<PatternEvent>;
}

// 5. A name taken out of an array parameter: the CLI reads it at each call.
function sendFirst(tracker: Eventra, [event, properties]: [string, Record<string, unknown>?]) {
  tracker.track(event, { userId: "nestjs_user", properties });
}

// 6. An index of a rest parameter: args[0] is the first argument of each call.
function sendArgs(tracker: Eventra, ...args: string[]) {
  tracker.track(args[0], { userId: "nestjs_user", properties: { argCount: args.length } });
}

// 7. A constant inside a namespace (a nested namespace and an enum in one work too), and a module imported as
//    `import * as PatternNames`. A plain string constant is read; an object kept in one
//    (`PatternEvents.Names.checkout`) is not yet, and is listed as a dynamic name.
namespace PatternEvents {
  export const NAMESPACE = "nestjs_namespace_const";
}

// 8. A tracking function handed on through a variable typed `any`.
function reportThroughAny(send: Send) {
  send("nestjs_any_tracker", { via: "any" });
}

@Injectable()
export class PatternsService {
  constructor(private tracker: TrackerService) {}

  private makeSender() {
    return (n: string, p?: Record<string, unknown>) => this.tracker.track(n, p);
  }

  // 3. A member of a call result whose type is declared (cli 2.7.11): the CLI reads the object getAnalytics() returns.
  getAnalytics(): Analytics {
    return { trackEvent: (n, p) => this.tracker.track(n, p) };
  }

  trackPatterns() {
    // 1. A tracking function kept behind a type cast (cli 2.7.10; `<Send>`, `!` and `satisfies` work too).
    const send = this.makeSender() as Send;
    send("nestjs_cast_tracker", { via: "cast" });
    reportPatterns({ send });
    const analytics = this.getAnalytics();
    analytics.trackEvent("nestjs_hook_member", { via: "typed result member" });
    const tracker = this.tracker.tracker;
    typedTracker(tracker).track("nestjs_typed_event", { userId: "nestjs_user", properties: { via: "typed tracker" } });
    sendFirst(tracker, ["nestjs_array_param", { via: "array parameter" }]);
    sendArgs(tracker, "nestjs_args_index", "second argument");
    tracker.track(PatternEvents.NAMESPACE, { userId: "nestjs_user", properties: { via: "namespace" } });
    tracker.track(PatternNames.STAR, { userId: "nestjs_user", properties: { via: "import * as" } });
    const viaAny: any = reportThroughAny;
    viaAny(send);
  }
}
