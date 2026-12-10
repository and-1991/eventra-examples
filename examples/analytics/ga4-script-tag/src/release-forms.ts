// Forms eventra-cli 2.7.12 reads through the ga4 preset, here through a gtag wrapper.
import * as Names from "./names";

// A constant inside a namespace (a plain string; an object inside a namespace is not read yet).
export namespace ScriptEvents {
  export const FAQ_OPENED = "ga4script_faq_opened";
}

// The event name taken out of an array parameter: read at each call.
export function sendFirst([name, params]: [string, Record<string, unknown>?]) {
  gtag("event", name, params);
}

// An index of a rest parameter.
export const sendByIndex = (...args: string[]) => gtag("event", args[0]);

export function sendReleaseForms() {
  sendFirst(["ga4script_array_param_used", { via: "array pattern" }]);
  sendByIndex("ga4script_rest_index_used");
  gtag("event", ScriptEvents.FAQ_OPENED);
  gtag("event", Names.CONTACT_OPENED);
}
