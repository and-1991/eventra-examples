// Third-party analytics for React Native, read by the CLI through the posthog / segment / amplitude sinks presets.
import PostHog from "posthog-react-native";
import { createClient } from "@segment/analytics-react-native";
import * as amplitude from "@amplitude/analytics-react-native";

export const posthog = new PostHog(process.env.EXPO_PUBLIC_POSTHOG_KEY ?? "phc_test", {
  host: "https://eu.i.posthog.com",
});

export const segment = createClient({ writeKey: process.env.EXPO_PUBLIC_SEGMENT_KEY ?? "test" });

amplitude.init(process.env.EXPO_PUBLIC_AMPLITUDE_KEY ?? "test");

export function reportPurchase(plan: string) {
  posthog.capture("rn_posthog_purchase", { plan });
  segment.track("RN Segment Purchase", { plan });
  amplitude.track("RN Amplitude Purchase", { plan });
}
