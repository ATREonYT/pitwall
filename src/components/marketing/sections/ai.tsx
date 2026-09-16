import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Reveal } from "@/components/marketing/ui/reveal";
import { Section } from "@/components/marketing/ui/section";
import { messages } from "@/lib/messages";

const t = messages.marketing.ai;

export function AiSection() {
  return (
    <Section id="ai">
      <div className="max-w-container mx-auto grid gap-12 lg:grid-cols-[1.1fr_0.9fr] lg:items-start lg:gap-16">
        <Reveal className="flex flex-col gap-6">
          <p className="label-mono text-brand">{t.eyebrow}</p>
          <h2 className="font-display max-w-[14ch] text-5xl sm:text-7xl">{t.title}</h2>
          <p className="text-muted-foreground max-w-[56ch] text-balance sm:text-lg">{t.lede}</p>
          <ul className="flex flex-col gap-3">
            {t.bullets.map((bullet) => (
              <li key={bullet.title} className="text-muted-foreground relative pl-7 before:absolute before:top-[0.65em] before:left-0 before:h-0.5 before:w-4 before:bg-brand">
                <span className="text-foreground font-semibold">{bullet.title}</span> {bullet.body}
              </li>
            ))}
          </ul>
        </Reveal>
        <Reveal delay={120}>
          <Card className="glass-2 gap-0 py-0">
            <CardHeader className="border-b px-4 py-3">
              <CardTitle className="label-mono text-muted-foreground flex items-center gap-2 font-normal">
                <span className="bg-ok inline-block size-1.5 rounded-full" aria-hidden="true" />
                {t.logTitle}
              </CardTitle>
            </CardHeader>
            <CardContent className="px-0">
              <ul aria-label={t.logTitle}>
                {t.log.map((entry) => (
                  <li key={`${entry.when}-${entry.what}`} className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 border-b px-4 py-3 text-sm last:border-b-0">
                    <span className="num text-muted-foreground text-xs">{entry.when}</span>
                    <span>
                      <span className="text-brand font-medium">{entry.what}</span> <span className="text-muted-foreground">{entry.detail}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </Reveal>
      </div>
    </Section>
  );
}
