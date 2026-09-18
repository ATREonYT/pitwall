import { Reveal } from "@/components/motion/reveal";
import { BetaForm } from "@/components/marketing/beta-form";
import Glow from "@/components/marketing/ui/glow";
import { Section } from "@/components/marketing/ui/section";
import { messages } from "@/lib/messages";
import { regionOptions } from "@/lib/regions";

const t = messages.marketing.beta;

export function Cta() {
  const regions = regionOptions();
  return (
    <Section id="beta" className="relative overflow-hidden">
      <div className="relative z-10 mx-auto grid max-w-6xl items-start gap-10 lg:grid-cols-12 lg:gap-12">
        <Reveal className="lg:col-span-5">
          <h2 className="font-display text-[clamp(2.75rem,7vw,5.5rem)]">{t.line}</h2>
        </Reveal>
        <Reveal delay={0.1} className="w-full lg:col-span-7">
          <BetaForm regions={regions} />
        </Reveal>
      </div>
      <div className="absolute inset-0 opacity-60" aria-hidden="true">
        <Glow variant="bottom" />
      </div>
    </Section>
  );
}
