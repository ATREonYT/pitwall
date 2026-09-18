import { CircleCheckBig } from "lucide-react";
import { Reveal } from "@/components/motion/reveal";
import { Section } from "@/components/marketing/ui/section";
import { messages } from "@/lib/messages";

const t = messages.marketing.tiers;

export function Tiers() {
  return (
    <Section id="sponsors">
      <div className="mx-auto flex max-w-6xl flex-col gap-10">
        <Reveal>
          <h2 className="font-display text-4xl sm:text-5xl lg:text-6xl">{t.line}</h2>
        </Reveal>
        <div className="grid gap-4 md:grid-cols-3">
          {t.items.map((item, index) => (
            <Reveal key={item.title} delay={index * 0.08} className="flex">
              <div className="bg-card hover:border-brand/40 flex w-full flex-col gap-5 rounded-3xl border p-6 transition-colors sm:p-7">
                <div className="flex flex-col gap-2">
                  <span className="label-mono text-brand-foreground">{item.kicker}</span>
                  <h3 className="font-display text-2xl sm:text-3xl">{item.title}</h3>
                </div>
                <ul className="flex flex-col gap-2.5">
                  {item.features.map((feature) => (
                    <li key={feature} className="text-muted-foreground flex items-center gap-2.5 text-sm">
                      <CircleCheckBig className="text-ok size-4 shrink-0" aria-hidden="true" />
                      {feature}
                    </li>
                  ))}
                </ul>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </Section>
  );
}
