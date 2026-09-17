import { AiSection } from "@/components/marketing/sections/ai";
import { Cta } from "@/components/marketing/sections/cta";
import { Faq } from "@/components/marketing/sections/faq";
import { MarketingFooter } from "@/components/marketing/sections/footer";
import { Hero } from "@/components/marketing/sections/hero";
import { MarqueeStrip } from "@/components/marketing/sections/marquee-strip";
import { Modules } from "@/components/marketing/sections/modules";
import { MarketingNavbar } from "@/components/marketing/sections/navbar";
import { Points } from "@/components/marketing/sections/points";
import { Showreel } from "@/components/marketing/sections/showreel";
import { Tiers } from "@/components/marketing/sections/tiers";
import { LayoutLines } from "@/components/marketing/ui/layout-lines";
import { ScrollProgress } from "@/components/marketing/ui/scroll-progress";

// TODO(T14): client-only spec-check demo. TODO(T16, T18): 3D "newest addition" demo.
export default function LandingPage() {
  return (
    <main id="top" className="bg-background text-foreground min-h-screen w-full">
      <ScrollProgress />
      <LayoutLines />
      <MarketingNavbar />
      <Hero />
      <Showreel />
      <MarqueeStrip />
      <Points />
      <Modules />
      <AiSection />
      <Tiers />
      <Faq />
      <Cta />
      <MarketingFooter />
    </main>
  );
}
