import { shareProduct, useGaAnalytics, useGaEvent, type GaEvent } from "../lib/tracking";
import { sendReleaseForms } from "../lib/release-forms";

export function TrackingPatterns() {
  // behind a type cast (2.7.10)
  const send = useGaEvent() as GaEvent;
  // a member of the hook's result, typed by the interface (2.7.11)
  const ga = useGaAnalytics();

  return (
    <section>
      <button onClick={() => send("cast_event_used")}>Cast event</button>
      <button onClick={() => shareProduct({ send }, "sku-1")}>Event function handed on</button>
      <button onClick={() => ga.trackEvent("hook_member_used")}>Hook result member</button>
      {/* array pattern, rest index, namespace, import * as, a tracker through `any` (cli 2.7.12) */}
      <button onClick={() => sendReleaseForms()}>CLI 2.7.12 forms</button>
    </section>
  );
}
