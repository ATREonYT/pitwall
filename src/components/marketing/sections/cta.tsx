import Glow from "@/components/marketing/ui/glow";
import { Section } from "@/components/marketing/ui/section";
import { BetaForm } from "@/components/marketing/beta-form";
import { messages } from "@/lib/messages";
import { regionOptions } from "@/lib/regions";

const t = messages.marketing.beta;

export function Cta() {
  const regions = regionOptions();
  return (
    <Section id="beta" className="group relative overflow-hidden">
      <div className="max-w-container relative z-10 mx-auto flex flex-col items-center gap-6 text-center sm:gap-8">
        <p className="label-mono text-brand">{t.eyebrow}</p>
        <h2 className="font-display max-w-[16ch] text-4xl sm:text-6xl">{t.title}</h2>
        <p className="text-muted-foreground max-w-[60ch] text-balance sm:text-lg">{t.lede}</p>
        <div className="w-full max-w-[640px]">
          <BetaForm regions={regions} />
        </div>
      </div>
      <div className="absolute top-0 left-0 h-full w-full translate-y-[1rem] opacity-80 transition-all duration-500 ease-in-out group-hover:translate-y-[-2rem] group-hover:opacity-100">
        <Glow variant="bottom" />
      </div>
    </Section>
  );
}
