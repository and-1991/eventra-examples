import { trackFeature } from "@acme/analytics";
import { CHECKOUT_COMPLETED } from "@acme/analytics/events";

// Imported as "@/lib/checkout": this app's own alias, read from apps/web/tsconfig.json (the nearest one).
export function completeCheckout(userId: string) {
  trackFeature(CHECKOUT_COMPLETED, userId, { app: "web" });
  trackFeature("monorepo_web_checkout_button", userId);
}
