import { Section } from "@/components/marketing/ui/section";
import { messages } from "@/lib/messages";

const t = messages.marketing.points;

export function Points() {
  return (
    <Section id="points">
      <div className="max-w-container mx-auto flex flex-col gap-12">
        <div className="flex flex-col items-center gap-4 text-center sm:gap-6">
          <p className="label-mono text-brand">{t.eyebrow}</p>
          <h2 className="font-display max-w-[20ch] text-4xl sm:text-6xl">{t.title}</h2>
          <p className="text-muted-foreground max-w-[60ch] text-balance sm:text-lg">{t.lede}</p>
        </div>
        <div className="mx-auto grid w-full max-w-[960px] grid-cols-2 gap-12 sm:grid-cols-4">
          {t.items.map((item) => (
            <div key={item.description} className="flex flex-col items-start gap-3 text-left">
              <div className="text-muted-foreground text-sm font-semibold">{item.label}</div>
              <div className="flex items-baseline gap-2">
                <div className="num from-foreground to-foreground dark:to-brand bg-linear-to-r bg-clip-text text-4xl font-medium text-transparent drop-shadow-[2px_1px_24px_var(--brand-foreground)] sm:text-5xl md:text-6xl">
                  {item.value}
                </div>
                {item.suffix ? <div className="num text-brand text-2xl font-semibold">{item.suffix}</div> : null}
              </div>
              <div className="text-muted-foreground text-sm font-semibold text-pretty">{item.description}</div>
            </div>
          ))}
        </div>
      </div>
    </Section>
  );
}
