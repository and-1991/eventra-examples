import { trackVanillaClick, trackVanillaPageView } from "./events";
import { listenForAnalyticsAttributes, trackPatterns } from "./patterns";
document.addEventListener("DOMContentLoaded", () => {
    console.log("DOM ready");
    trackVanillaPageView();
    trackPatterns();
    listenForAnalyticsAttributes();
    const btn = document.getElementById("btn");
    if (!btn) {
        console.error("Button not found");
        return;
    }
    btn.addEventListener("click", () => {
        trackVanillaClick();
    });
});
