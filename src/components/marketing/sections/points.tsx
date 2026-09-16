import { Reveal } from "@/components/marketing/ui/reveal";
import { Section } from "@/components/marketing/ui/section";
import { messages } from "@/lib/messages";

const t = messages.marketing.points;

/** Editorial rows: index, oversized number, what it means. */
export function Points() {
  return (
    <Section id="points">
      <div className="max-w-container mx-auto flex flex-col gap-12 lg:gap-16">
        <Reveal className="grid gap-4 lg:grid-cols-[1fr_1fr] lg:items-end">
          <div className="flex flex-col gap-4">
            <p className="label-mono text-brand">{t.eyebrow}</p>
            <h2 className="font-display text-5xl sm:text-7xl">{t.title}</h2>
          </div>
          <p className="text-muted-foreground max-w-[52ch] text-balance sm:text-lg lg:justify-self-end">{t.lede}</p>
        </Reveal>
        <div className="border-t">
          {t.items.map((item, index) => (
            <Reveal key={item.description} delay={index * 60}>
              <div className="grid grid-cols-[3rem_1fr] items-baseline gap-4 border-b py-6 sm:grid-cols-[4rem_minmax(0,0.7fr)_minmax(0,1fr)] sm:gap-8 sm:py-8">
                <span className="num text-muted-foreground text-sm">{String(index + 1).padStart(2, "0")}</span>
                <div className="flex items-baseline gap-2">
                  <span className="num font-display text-brand text-6xl leading-none sm:text-8xl">{item.value}</span>
                  {item.suffix ? <span className="num text-brand text-2xl sm:text-3xl">{item.suffix}</span> : null}
                </div>
                <div className="col-start-2 flex flex-col gap-1 sm:col-start-3">
                  <span className="label-mono text-muted-foreground">{item.label}</span>
                  <span className="text-foreground text-lg text-balance sm:text-2xl">{item.description}</span>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </Section>
  );
}
