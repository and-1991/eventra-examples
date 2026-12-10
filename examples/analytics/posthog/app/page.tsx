import { PricingCards } from "../components/PricingCards";
import { TrackingPatterns } from "../components/TrackingPatterns";

export default function Home() {
  return (
    <main>
      <h1>Eventra + PostHog</h1>
      <PricingCards />
      <TrackingPatterns />
    </main>
  );
}
