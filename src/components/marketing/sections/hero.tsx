import { ArrowRightIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import Glow from "@/components/marketing/ui/glow";
import { Mockup, MockupFrame } from "@/components/marketing/ui/mockup";
import { Section } from "@/components/marketing/ui/section";
import { HeroPreview } from "@/components/marketing/hero-preview";
import { siteConfig } from "@/config/site";
import { messages } from "@/lib/messages";

const t = messages.marketing.hero;

export function Hero() {
  return (
    <Section className="fade-bottom overflow-hidden pb-0 sm:pb-0 md:pb-0">
      <div className="max-w-container mx-auto flex flex-col gap-12 pt-16 sm:gap-24">
        <div className="flex flex-col items-center gap-6 text-center sm:gap-12">
          <Badge variant="outline" className="animate-appear gap-2">
            <span className="text-muted-foreground">{t.badge}</span>
            <a href={siteConfig.links.beta} className="flex items-center gap-1">
              {t.badgeLink}
              <ArrowRightIcon className="size-3" />
            </a>
          </Badge>
          <h1 className="animate-appear font-display relative z-10 max-w-[14ch] text-5xl leading-none text-balance drop-shadow-2xl sm:text-7xl md:text-8xl">
            {t.headline} <span className="text-brand">{t.headlineAccent}</span>
          </h1>
          <p className="text-md animate-appear text-muted-foreground relative z-10 max-w-[740px] font-medium text-balance opacity-0 delay-100 sm:text-xl">
            {t.lede}
          </p>
          <div className="animate-appear relative z-10 flex flex-wrap items-center justify-center gap-4 opacity-0 delay-300">
            <Button size="lg" asChild>
              <a href={siteConfig.links.beta}>{t.primary}</a>
            </Button>
            <Button size="lg" variant="outline" asChild>
              <a href={siteConfig.links.modules}>{t.secondary}</a>
            </Button>
            <span className="text-muted-foreground text-sm">{t.note}</span>
          </div>
          <div className="relative w-full pt-12">
            <MockupFrame className="animate-appear opacity-0 delay-700" size="small">
              <Mockup type="responsive" className="bg-background/90 w-full rounded-xl border-0">
                <HeroPreview />
              </Mockup>
            </MockupFrame>
            <Glow variant="top" className="animate-appear-zoom opacity-0 delay-1000" />
          </div>
        </div>
      </div>
    </Section>
  );
}
