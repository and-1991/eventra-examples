import { tracker, trackFeature } from "@acme/analytics";
import { API_STARTED, CHECKOUT_COMPLETED } from "@acme/analytics/events";

trackFeature(API_STARTED, "monorepo_api");
trackFeature(CHECKOUT_COMPLETED, "monorepo_user", { plan: "pro" });
trackFeature("monorepo_api_inline", "monorepo_api");

const { delivered, pending } = await tracker.flush();
console.log(`Eventra flushed: ${delivered} delivered, ${pending} pending`);
