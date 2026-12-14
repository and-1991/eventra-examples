import type { GatsbyBrowser } from "gatsby";
import { trackFeature } from "./src/lib/tracker";

// Gatsby is a single-page app after the first load: onRouteUpdate fires for every client-side navigation.
// The tracker is imported here, in browser-only code, so static HTML builds never construct it.
export const onRouteUpdate: GatsbyBrowser["onRouteUpdate"] = ({ location }) => {
  trackFeature("gatsby_route_update", { path: location.pathname });
};

// Sends the value of an `event="..."` attribute on click; the CLI reads the attribute statically.
export const onClientEntry: GatsbyBrowser["onClientEntry"] = () => {
  document.addEventListener("click", (e) => {
    const name = (e.target as HTMLElement).closest("[event]")?.getAttribute("event");
    if (name) trackFeature(name);
  });
};
