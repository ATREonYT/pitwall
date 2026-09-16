import { Section } from "@/components/marketing/ui/section";
import { TierColumn } from "@/components/marketing/ui/tier-column";
import { messages } from "@/lib/messages";

const t = messages.marketing.tiers;
const VARIANTS = ["glow-brand", "default", "glow"] as const;

export function Tiers() {
  return (
    <Section id="sponsors">
      <div className="mx-auto flex max-w-6xl flex-col items-center gap-12">
        <div className="flex flex-col items-center gap-4 px-4 text-center">
          <p className="label-mono text-brand">{t.eyebrow}</p>
          <h2 className="font-display max-w-[20ch] text-4xl sm:text-6xl">{t.title}</h2>
          <p className="text-muted-foreground max-w-[60ch] text-balance sm:text-lg">{t.lede}</p>
        </div>
        <div className="max-w-container mx-auto grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {t.items.map((item, index) => (
            <TierColumn
              key={item.title}
              kicker={item.kicker}
              title={item.title}
              description={item.description}
              features={item.features}
              variant={VARIANTS[index] ?? "default"}
            />
          ))}
        </div>
      </div>
    </Section>
  );
}
