// Ways of handing a tracking function around that eventra-cli reads since 2.7.10, 2.7.11 and 2.7.12.
// Each sends its own event, so you can see it in the mock server and in eventra.json after `eventra sync`.
import type { Eventra } from "@eventra_dev/eventra-sdk";
import { tracker } from "./tracker";
import * as PatternNames from "./pattern-events";

export type Send = (name: string, props?: Record<string, unknown>) => void;

function makeSender() {
  return (n: string, p?: Record<string, unknown>) => tracker.track(n, p);
}

// 1. A tracking function kept behind a type cast (cli 2.7.10; `<Send>`, `!` and `satisfies` work too).
const send = makeSender() as Send;

// 2. A tracking function handed to another function that writes the name itself (cli 2.7.10).
//    Works as a plain argument, as `{ send }` / `{ send: s }` and as `options.send(...)`.
function reportPatterns({ send }: { send: Send }) {
  send("hono_passed_tracker", { via: "argument" });
}

// 3. A member of a call result whose type is declared (cli 2.7.11): the CLI reads the object getAnalytics() returns.
export interface Analytics {
  trackEvent: Send;
}
export function getAnalytics(): Analytics {
  return { trackEvent: (n, p) => tracker.track(n, p) };
}

// The forms below are read since eventra-cli 2.7.12; the typed tracker needs eventra-sdk 2.3.0.

// 4. Typed event names (sdk 2.3.0): a tracker typed with a union of names takes only those, so a typo is a
//    compile error. The one tracker of the app is cast here, not a second one made; the CLI follows the cast.
type PatternEvent = "hono_typed_event";
const typed = tracker as Eventra<PatternEvent>;

// 5. A name taken out of an array parameter: the CLI reads it at each call.
function sendFirst([event, properties]: [string, Record<string, unknown>?]) {
  tracker.track(event, { properties });
}

// 6. An index of a rest parameter: args[0] is the first argument of each call.
function sendArgs(...args: string[]) {
  tracker.track(args[0], { properties: { argCount: args.length } });
}

// 7. A constant inside a namespace (a nested namespace and an enum in one work too), and a module imported as
//    `import * as PatternNames`. A plain string constant is read; an object kept in one
//    (`PatternEvents.Names.checkout`) is not yet, and is listed as a dynamic name.
namespace PatternEvents {
  export const NAMESPACE = "hono_namespace_const";
}

// 8. A tracking function handed on through a variable typed `any`.
function reportThroughAny({ send }: { send: Send }) {
  send("hono_any_tracker", { via: "any" });
}

export function trackPatterns() {
  send("hono_cast_tracker", { via: "cast" });
  reportPatterns({ send });
  const analytics = getAnalytics();
  analytics.trackEvent("hono_hook_member", { via: "typed result member" });
  typed.track("hono_typed_event", { properties: { via: "typed tracker" } });
  sendFirst(["hono_array_param", { via: "array parameter" }]);
  sendArgs("hono_args_index", "second argument");
  tracker.track(PatternEvents.NAMESPACE, { properties: { via: "namespace" } });
  tracker.track(PatternNames.STAR, { properties: { via: "import * as" } });
  const viaAny: any = reportThroughAny;
  viaAny({ send });
}
