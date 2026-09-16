import { Reveal } from "@/components/marketing/ui/reveal";
import { TierColumn } from "@/components/marketing/ui/tier-column";
import { messages } from "@/lib/messages";

const t = messages.marketing.tiers;

/** Full-bleed brand panel: the high-contrast block. */
export function Tiers() {
  return (
    <section id="sponsors" className="bg-brand text-primary-foreground line-b px-4 py-16 sm:py-24 md:py-32">
      <div className="max-w-container mx-auto flex flex-col gap-12 lg:gap-16">
        <Reveal className="grid gap-6 lg:grid-cols-[1fr_1fr] lg:items-end">
          <div className="flex flex-col gap-4">
            <p className="label-mono text-primary-foreground/70">{t.eyebrow}</p>
            <h2 className="font-display text-[clamp(3.5rem,11vw,9rem)] leading-[0.88]">{t.big}</h2>
          </div>
          <div className="flex flex-col gap-3 lg:justify-self-end">
            <p className="font-display text-2xl sm:text-3xl">{t.title}</p>
            <p className="text-primary-foreground/80 max-w-[52ch] text-balance sm:text-lg">{t.lede}</p>
          </div>
        </Reveal>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
          {t.items.map((item, index) => (
            <Reveal key={item.title} delay={index * 80} className="flex">
              <TierColumn variant="inverse" className="w-full" kicker={item.kicker} title={item.title} description={item.description} features={item.features} />
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
