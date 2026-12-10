import { OpenPanel } from "@openpanel/web";

// One shared client for the whole app. trackAttributes sends a click on a <button> or <a> with a
// data-track attribute as an event of that name (the other data-* attributes become its properties).
export const op = new OpenPanel({
  clientId: import.meta.env.VITE_OPENPANEL_CLIENT_ID ?? "test",
  apiUrl: "http://localhost:4000/openpanel",
  trackAttributes: true,
  trackScreenViews: true, // screen_view is sent by the SDK, not named in the code
});

// The script tag (op1.js) puts a callable `window.op` on the page; with the npm package this app
// installs a small one of its own, so code written for the snippet works here too.
window.op = ((method: string, ...args: unknown[]) => {
  const fn = (op as unknown as Record<string, (...a: unknown[]) => unknown>)[method];
  if (typeof fn === "function") void fn.apply(op, args);
}) as unknown as Window["op"];

// Thin wrapper: call sites pass event names from lib/events.ts
export function trackEvent(name: string, properties?: Record<string, unknown>) {
  void op.track(name, properties);
}
