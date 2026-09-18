import { Reveal } from "@/components/motion/reveal";
import { Section } from "@/components/marketing/ui/section";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { messages } from "@/lib/messages";

const t = messages.marketing.ai;

export function AiSection() {
  return (
    <Section id="ai">
      <div className="mx-auto grid max-w-6xl items-center gap-10 lg:grid-cols-12 lg:gap-12">
        <Reveal className="flex flex-col gap-4 lg:col-span-5">
          <h2 className="font-display text-4xl sm:text-5xl lg:text-6xl">{t.line}</h2>
          <p className="text-muted-foreground max-w-[40ch] text-base sm:text-lg">{t.note}</p>
        </Reveal>
        <Reveal delay={0.1} className="min-w-0 lg:col-span-7">
          <Card className="glow-brand gap-0 rounded-3xl py-0">
            <CardHeader className="border-b px-5 py-3">
              <CardTitle className="label-mono text-muted-foreground flex items-center gap-2 font-normal">
                <span className="bg-ok inline-block size-1.5 rounded-full" aria-hidden="true" />
                {t.logTitle}
              </CardTitle>
            </CardHeader>
            <CardContent className="px-0">
              <ul aria-label={t.logTitle}>
                {t.log.map((entry) => (
                  <li key={`${entry.when}-${entry.what}`} className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 border-b px-5 py-3.5 text-sm last:border-b-0">
                    <span className="num text-muted-foreground text-xs">{entry.when}</span>
                    <span>
                      <span className="text-brand-foreground font-medium">{entry.what}</span> <span className="text-muted-foreground">{entry.detail}</span>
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
