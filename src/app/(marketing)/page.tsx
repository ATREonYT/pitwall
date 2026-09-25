import type { Metadata } from "next";
import { Landing } from "@/components/marketing/landing";
import { workSample } from "@/lib/build/sample";
import { messages } from "@/lib/messages";
import { raceSample } from "@/lib/race/sample";
import { regionOptions } from "@/lib/regions";

/** The name alone says nothing to someone meeting it in a search result or a shared link. */
export const metadata: Metadata = { title: { absolute: messages.site.meta.title } };

/**
 * The landing. Region names for the beta form are worked out here, on the server, and handed
 * down: the client's ICU spells a few of them differently, and a page that computes them twice
 * fails to hydrate. The sample car's race figures and its fortnight of work come the same way,
 * from the product's own model and log, so the page carries the answers and not the model.
 */
export default function LandingPage() {
  return <Landing regions={regionOptions()} race={raceSample()} work={workSample()} />;
}
