import { HeroPreview } from "@/components/marketing/hero-preview";
import { Mockup, MockupFrame } from "@/components/marketing/ui/mockup";
import { Reveal } from "@/components/marketing/ui/reveal";
import { messages } from "@/lib/messages";

const t = messages.marketing;

/** The timing board as one wide panel, the way a studio would run its showreel. */
export function Showreel() {
  return (
    <section id="showreel" className="px-4 pt-6 pb-12 sm:pb-16">
      <div className="max-w-container mx-auto flex flex-col gap-4">
        <Reveal>
          <div className="parallax-media">
            <MockupFrame size="large">
              <Mockup type="responsive" className="bg-background/90 w-full rounded-xl border-0">
                <HeroPreview />
              </Mockup>
            </MockupFrame>
          </div>
        </Reveal>
        <div className="label-mono text-muted-foreground flex flex-wrap items-center justify-between gap-2 px-1">
          <span>{t.showreel.label}</span>
          <span>{t.showreel.note}</span>
        </div>
        <dl className="grid grid-cols-1 gap-px overflow-hidden rounded-xl border sm:grid-cols-3">
          {t.hero.facts.map((fact) => (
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
