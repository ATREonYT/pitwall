import Glow from "@/components/marketing/ui/glow";
import { Reveal } from "@/components/marketing/ui/reveal";
import { Section } from "@/components/marketing/ui/section";
import { BetaForm } from "@/components/marketing/beta-form";
import { messages } from "@/lib/messages";
import { regionOptions } from "@/lib/regions";

const t = messages.marketing.beta;

export function Cta() {
  const regions = regionOptions();
  return (
    <Section id="beta" className="group relative overflow-hidden">
      <div className="max-w-container relative z-10 mx-auto grid gap-12 lg:grid-cols-[1fr_1fr] lg:items-start lg:gap-16">
        <Reveal className="flex flex-col gap-6">
          <p className="label-mono text-brand">{t.eyebrow}</p>
          <h2 className="font-display text-[clamp(3rem,9vw,7rem)] leading-[0.9] text-balance">{t.title}</h2>
          <p className="text-muted-foreground max-w-[48ch] text-balance sm:text-lg">{t.lede}</p>
        </Reveal>
        <Reveal delay={120} className="w-full">
          <BetaForm regions={regions} />
        </Reveal>
      </div>
      <div className="absolute top-0 left-0 h-full w-full translate-y-[1rem] opacity-80 transition-all duration-500 ease-in-out group-hover:translate-y-[-2rem] group-hover:opacity-100">
        <Glow variant="bottom" />
      </div>
    </Section>
  );
}
