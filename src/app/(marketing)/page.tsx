import { RefinedLanding } from "@/components/marketing/refined-landing";
import { regionOptions } from "@/lib/regions";

/**
 * The landing. Region names for the beta form are worked out here, on the server, and handed
 * down: the client's ICU spells a few of them differently, and a page that computes them twice
 * fails to hydrate.
 */
export default function LandingPage() {
  return <RefinedLanding regions={regionOptions()} />;
}
