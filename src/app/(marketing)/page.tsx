import { AiSection } from "@/components/marketing/sections/ai";
import { Cta } from "@/components/marketing/sections/cta";
import { MarketingFooter } from "@/components/marketing/sections/footer";
import { Hero } from "@/components/marketing/sections/hero";
import { MarketingNavbar } from "@/components/marketing/sections/navbar";
import { Product } from "@/components/marketing/sections/product";
import { Tiers } from "@/components/marketing/sections/tiers";
import { ScrollProgress } from "@/components/marketing/ui/scroll-progress";

// Next for this page (docs/DIRECTION.md): a 3D "newest addition" demo (T16, T18) and the spec-check demo (T14).
export default function LandingPage() {
  return (
    <main id="top" className="bg-background text-foreground min-h-screen w-full">
      <ScrollProgress />
      <MarketingNavbar />
      <Hero />
      <Product />
      <AiSection />
      <Tiers />
      <Cta />
      <MarketingFooter />
    </main>
  );
}
