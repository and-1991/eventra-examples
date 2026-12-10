import { sendReleaseForms } from "./release-forms";

// gtag.js is loaded by the script tag in index.html. The ga4 preset reads gtag("event", name)
// and window.gtag("event", name); other commands such as gtag("config", id) are not events.
const PRICE_LIST_DOWNLOADED = "ga4script_price_list_downloaded";

gtag("config", "G-TEST", { send_page_view: false }); // not an event
gtag("event", "ga4script_page_opened", { page_path: location.pathname });

document.getElementById("newsletter")?.addEventListener("click", () => {
  window.gtag("event", "ga4script_newsletter_subscribed", { source: "header" });
});

document.getElementById("download")?.addEventListener("click", () => {
  gtag("event", PRICE_LIST_DOWNLOADED, { format: "pdf" });
});

// array pattern, rest index, namespace, import * as (cli 2.7.12)
document.getElementById("forms")?.addEventListener("click", () => sendReleaseForms());
