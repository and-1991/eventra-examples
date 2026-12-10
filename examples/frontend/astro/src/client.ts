import { trackFeature, tracker } from "./lib/tracker";
import { trackAstroClick, trackAstroPageView } from "./events";

// for the inline define:vars script in index.astro, which cannot import modules
declare global {
  interface Window {
    trackFeature: typeof trackFeature;
  }
}
window.trackFeature = trackFeature;


// One delegated listener sends the data-analytics attribute of whatever was clicked.
document.addEventListener("click", (e) => {
  const el = (e.target as HTMLElement | null)?.closest<HTMLElement>("[data-analytics]");
  if (el?.dataset.analytics) tracker.track(el.dataset.analytics);
});

window.addEventListener("DOMContentLoaded", () => {
  console.log("DOM ready");
  // SDK 2.3.0: replaces the default properties (pass the whole object).
  tracker.setDefaultProperties({ example: "astro", side: "browser" });
  trackAstroPageView();

  const btn = document.getElementById("btn");
  console.log("btn:", btn);

  if (!btn) {
    console.error("Button not found");
    return;
  }

  btn.addEventListener("click", () => {
    trackAstroClick();
  });
});
