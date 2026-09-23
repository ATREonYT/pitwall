import { Landing } from "@/components/marketing/landing";
import { raceSample } from "@/lib/race/sample";
import { regionOptions } from "@/lib/regions";

/**
 * The landing. Region names for the beta form are worked out here, on the server, and handed
 * down: the client's ICU spells a few of them differently, and a page that computes them twice
 * fails to hydrate. The sample car's race figures come the same way, from the product's own model,
 * so the page carries the answers and not the model.
 */
export default function LandingPage() {
  return <Landing regions={regionOptions()} race={raceSample()} />;
}
