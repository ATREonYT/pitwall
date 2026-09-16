import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Section } from "@/components/marketing/ui/section";
import { messages } from "@/lib/messages";

const t = messages.marketing.faq;

export function Faq() {
  return (
    <Section id="faq">
      <div className="max-w-container mx-auto flex flex-col items-center gap-8">
        <h2 className="font-display text-center text-4xl sm:text-6xl">{t.title}</h2>
        <Accordion type="single" collapsible className="w-full max-w-[800px]">
          {t.items.map((item, index) => (
            <AccordionItem key={item.q} value={`item-${index + 1}`}>
              <AccordionTrigger className="text-left text-base sm:text-lg">{item.q}</AccordionTrigger>
              <AccordionContent>
                <p className="text-muted-foreground max-w-[640px] text-balance">{item.a}</p>
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </Section>
  );
}
