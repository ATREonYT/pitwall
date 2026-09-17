import { ArrowDownIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { HeatField } from "@/components/marketing/heat-field";
import { RotatingWord } from "@/components/marketing/rotating-word";
import { siteConfig } from "@/config/site";
import { messages } from "@/lib/messages";

const t = messages.marketing.hero;

/** Full-viewport hero: the airflow visual behind, oversized type in front, one rotating word. */
export function Hero() {
  return (
    <section className="relative flex min-h-svh flex-col justify-end overflow-hidden px-4 pt-32 pb-8 sm:pb-10">
      <div className="absolute inset-0" aria-hidden="true">
        <HeatField />
      </div>
      <div className="hero-fade absolute inset-0" aria-hidden="true" />
      <div className="max-w-container relative mx-auto flex w-full flex-col gap-8 sm:gap-10">
        <div className="flex flex-col gap-4">
          <p className="label-mono text-brand animate-appear">{t.kicker}</p>
          <h1 className="font-display text-[clamp(3.5rem,11vw,10.5rem)] leading-[0.86] tracking-[-0.01em]">
            <span className="block overflow-hidden">
              <span className="animate-rise block">{t.headlineLead}</span>
            </span>
            <span className="block overflow-hidden">
              <RotatingWord words={t.rotating} className="text-heat" />
            </span>
          </h1>
        </div>
        <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_auto] md:items-end">
          <p className="animate-appear text-muted-foreground max-w-[50ch] text-lg text-balance opacity-0 delay-100 sm:text-xl">{t.lede}</p>
          <div className="animate-appear flex flex-wrap gap-3 opacity-0 delay-300">
            <Button size="lg" asChild>
              <a href={siteConfig.links.beta}>{t.primary}</a>
            </Button>
            <Button size="lg" variant="outline" asChild>
              <a href={siteConfig.links.modules}>{t.secondary}</a>
            </Button>
          </div>
        </div>
        <div className="label-mono text-muted-foreground animate-appear flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t pt-4 opacity-0 delay-500">
          <ul className="flex flex-wrap gap-x-4 gap-y-2" aria-label={t.badge}>
            {t.meta.map((item, index) => (
              <li key={item} className="flex items-center gap-4">
                {index > 0 ? <span aria-hidden="true" className="bg-brand inline-block size-1.5" /> : null}
                {item}
              </li>
            ))}
          </ul>
          <a href={siteConfig.links.modules} className="hover:text-foreground flex items-center gap-2">
            {t.scroll}
            <ArrowDownIcon className="size-3.5" aria-hidden="true" />
          </a>
        </div>
      </div>
    </section>
  );
}
