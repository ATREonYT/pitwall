import { ArrowRightIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import Glow from "@/components/marketing/ui/glow";
import { Mockup, MockupFrame } from "@/components/marketing/ui/mockup";
import { HeroPreview } from "@/components/marketing/hero-preview";
import { siteConfig } from "@/config/site";
import { messages } from "@/lib/messages";

const t = messages.marketing.hero;

/** Editorial hero: meta strip, oversized headline, the product panel as the visual, three facts. */
export function Hero() {
  return (
    <section className="line-b relative overflow-hidden px-4 pt-24 pb-12 sm:pt-32 sm:pb-16">
      <Glow variant="above" className="opacity-60" />
      <div className="max-w-container relative mx-auto flex flex-col gap-12 lg:gap-16">
        <div className="grid gap-10 lg:grid-cols-[1.15fr_0.85fr] lg:items-end">
          <div className="flex flex-col gap-6">
            <ul className="label-mono text-muted-foreground animate-appear flex flex-wrap gap-x-4 gap-y-2" aria-label={t.badge}>
              {t.meta.map((item, index) => (
                <li key={item} className="flex items-center gap-4">
                  {index > 0 ? <span aria-hidden="true" className="bg-brand inline-block size-1.5" /> : null}
                  {item}
                </li>
              ))}
            </ul>
            <h1 className="animate-appear font-display relative z-10 text-[clamp(3.75rem,9.5vw,8.5rem)] leading-[0.88] tracking-[-0.01em] text-balance">
              {t.headline} <span className="text-brand">{t.headlineAccent}</span>
            </h1>
            <p className="animate-appear text-muted-foreground max-w-[56ch] text-lg text-balance opacity-0 delay-100 sm:text-xl">{t.lede}</p>
            <div className="animate-appear flex flex-wrap items-center gap-4 opacity-0 delay-300">
              <Button size="lg" asChild>
                <a href={siteConfig.links.beta}>{t.primary}</a>
              </Button>
              <Button size="lg" variant="outline" asChild>
                <a href={siteConfig.links.modules}>{t.secondary}</a>
              </Button>
              <Badge variant="outline" className="gap-2 py-1">
                <span className="text-muted-foreground">{t.badge}</span>
                <a href={siteConfig.links.beta} className="flex items-center gap-1">
                  {t.badgeLink}
                  <ArrowRightIcon className="size-3" />
                </a>
              </Badge>
            </div>
          </div>
          <div className="relative">
            <MockupFrame className="animate-appear opacity-0 delay-500" size="small">
              <Mockup type="responsive" className="bg-background/90 w-full rounded-xl border-0">
                <HeroPreview />
              </Mockup>
            </MockupFrame>
          </div>
        </div>
        <dl className="animate-appear grid grid-cols-1 gap-px overflow-hidden rounded-xl border opacity-0 delay-700 sm:grid-cols-3">
          {t.facts.map((fact) => (
            <div key={fact.value} className="bg-card flex flex-col gap-1 px-5 py-4">
              <dt className="num text-brand text-3xl font-bold sm:text-4xl">{fact.value}</dt>
              <dd className="text-muted-foreground text-sm">{fact.label}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
