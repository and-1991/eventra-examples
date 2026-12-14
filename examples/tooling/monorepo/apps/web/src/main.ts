import posthog from "posthog-js";
import { completeCheckout } from "@/lib/checkout";

posthog.init("phc_test", { api_host: "https://eu.i.posthog.com" });

document.querySelector("#buy")?.addEventListener("click", () => {
  completeCheckout("monorepo_user");
  // PostHog lives only in this app's package.json; `eventra init` at the root still finds it.
  posthog.capture("monorepo_web_posthog_purchase");
});
