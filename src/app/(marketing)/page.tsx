import { Intro } from "@/components/marketing/intro";
import { Cta } from "@/components/marketing/sections/cta";
import { MarketingFooter } from "@/components/marketing/sections/footer";
import { Hero } from "@/components/marketing/sections/hero";
import { MarketingNavbar } from "@/components/marketing/sections/navbar";
import { CarPanel, FreePanel, PlanPanel, StancePanel, TodayPanel } from "@/components/marketing/sections/panels";

// Next for this page (docs/DIRECTION.md): the 3D "newest addition" demo (T16, T18) and the spec-check demo (T14).
export default function LandingPage() {
  return (
    <main id="top" className="page-bg text-foreground min-h-screen w-full">
      <Intro />
      <MarketingNavbar />
      <Hero />
      <div className="relative">
        <TodayPanel />
        <PlanPanel />
        <CarPanel />
        <StancePanel />
        <FreePanel />
        <Cta />
      </div>
      <MarketingFooter />
    </main>
  );
}
