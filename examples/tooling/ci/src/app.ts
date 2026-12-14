import { Eventra } from "@eventra_dev/eventra-sdk";

// The app whose event list the pipelines below check and upload.
export const tracker = new Eventra({ apiKey: process.env.EVENTRA_API_KEY ?? "test", endpoint: "http://localhost:4000/track" });

export function onCheckout(userId: string) {
  tracker.withUser(userId).track("ci_checkout_started");
}

export function onExport(userId: string) {
  tracker.withUser(userId).track("ci_export_clicked");
}
