"use client";

import { handleMetric, useAnalytics, usePostHogCapture, type Capture } from "../lib/capture";
import { sendReleaseForms } from "../lib/release-forms";

export function TrackingPatterns() {
  // behind a type cast (2.7.10)
  const capture = usePostHogCapture() as Capture;
  // a member of the hook's result, typed by the interface (2.7.11)
  const analytics = useAnalytics();

  return (
    <section>
      <button onClick={() => capture("cast_capture_used")}>Cast capture</button>
      <button onClick={() => handleMetric(capture, 5)}>Capture handed to a function</button>
      <button onClick={() => analytics.trackEvent("hook_member_used")}>Hook result member</button>
      {/* array pattern, rest index, namespace, import * as, a tracker through `any` (cli 2.7.12) */}
      <button onClick={() => sendReleaseForms()}>CLI 2.7.12 forms</button>
    </section>
  );
}
