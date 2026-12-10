import { reportUpload, useSegmentAnalytics, useSegmentTrack, type Track } from "../lib/tracking";
import { sendReleaseForms } from "../lib/release-forms";

export function TrackingPatterns() {
  // behind a type cast (2.7.10)
  const track = useSegmentTrack() as Track;
  // a member of the hook's result, typed by the interface (2.7.11)
  const segment = useSegmentAnalytics();

  return (
    <section>
      <button onClick={() => track("Cast Track Used")}>Cast track</button>
      <button onClick={() => reportUpload({ track }, 3)}>Track handed to a function</button>
      <button onClick={() => segment.trackEvent("Hook Member Used")}>Hook result member</button>
      {/* array pattern, rest index, namespace, import * as, a tracker through `any` (cli 2.7.12) */}
      <button onClick={() => sendReleaseForms()}>CLI 2.7.12 forms</button>
    </section>
  );
}
