import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Reveal } from "@/components/marketing/ui/reveal";
import { Section } from "@/components/marketing/ui/section";
import { messages } from "@/lib/messages";

const t = messages.marketing.faq;

export function Faq() {
  return (
    <Section id="faq">
      <div className="max-w-container mx-auto grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
        <Reveal>
          <h2 className="font-display text-5xl sm:text-7xl">{t.title}</h2>
        </Reveal>
        <Reveal delay={100}>
          <Accordion type="single" collapsible className="w-full">
            {t.items.map((item, index) => (
              <AccordionItem key={item.q} value={`item-${index + 1}`}>
                <AccordionTrigger className="py-5 text-left text-lg font-medium sm:text-xl">{item.q}</AccordionTrigger>
                <AccordionContent>
                  <p className="text-muted-foreground max-w-[60ch] text-base text-balance">{item.a}</p>
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </Reveal>
      </div>
    </Section>
  );
}
