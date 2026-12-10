import { tracker } from "./tracker";
import * as PatternNames from "./pattern-names";
// A factory that hands back a tracking function.
function makeCapture() {
    return (name, props) => tracker.track(name, props);
}
function getAnalytics() {
    return { trackEvent: (name, props) => tracker.track(name, props) };
}
// The name is written here; the function that sends it comes from the caller (read since 2.7.10).
function download({ capture }) {
    capture("vanilla_passed_tracker");
}
// cli 2.7.12: a wrapper that takes its name out of an array pattern, read at each call.
function sendFirst([event, props]) {
    tracker.track(event, { properties: props });
}
// cli 2.7.12: a wrapper that reads an index of its rest parameter.
const sendArgs = (...args) => tracker.track(args[0]);
// cli 2.7.12: a constant inside a namespace (a plain string; an object inside one is not read, FINDINGS #23).
var PatternEvents;
(function (PatternEvents) {
    PatternEvents.NAMESPACE = "vanilla_namespace_const";
})(PatternEvents || (PatternEvents = {}));
const typed = tracker;
// cli 2.7.12: a tracking function handed on through a variable typed `any`.
function reportAny({ send }) {
    send("vanilla_any_tracker");
}
const viaAny = reportAny;
export function trackPatterns() {
    // Behind a type cast (read since 2.7.10).
    const capture = makeCapture();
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
        const el = e.target?.closest("[data-analytics]");
        const name = el?.dataset.analytics;
        if (name)
            tracker.track(name);
    });
}
