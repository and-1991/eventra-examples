import { useEffect, useState } from "react";
import { trackEvent } from "../lib/openpanel";
import { EVENTS } from "../lib/events";

const PLANS = ["starter", "team"] as const;

export function Plans() {
  const [annual, setAnnual] = useState(false);

  useEffect(() => {
    trackEvent(EVENTS.planViewed, { plans: PLANS.length });
  }, []);

  return (
    <section>
      <h2>Plans</h2>
      {PLANS.map((plan) => (
        <button key={plan} onClick={() => trackEvent(EVENTS.planChosen, { plan, annual })}>
          Choose {plan}
        </button>
      ))}
      {/* trackAttributes: the click sends "openpanel_billing_toggled" with { period } from data-period */}
      <button data-track="openpanel_billing_toggled" data-period={annual ? "monthly" : "annual"} onClick={() => setAnnual(!annual)}>
        {annual ? "Annual" : "Monthly"} billing
      </button>
      {/* a data-track spread written in place: only an annual plan sends it */}
      <a href="#faq" {...(annual ? { "data-track": "openpanel_annual_faq_opened" } : {})}>
        Billing FAQ
      </a>
    </section>
  );
}
