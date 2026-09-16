import { BookOpen, CalendarRange, FolderOpen, Layers, ListChecks, Ruler, Wallet, Wrench, type LucideIcon } from "lucide-react";
import { Item, ItemDescription, ItemIcon, ItemTitle } from "@/components/marketing/ui/item";
import { Section } from "@/components/marketing/ui/section";
import { messages } from "@/lib/messages";

const t = messages.marketing.modules;

const ICONS: Record<string, LucideIcon> = {
  plan: CalendarRange,
  today: ListChecks,
  log: Layers,
  spec: Ruler,
  workshop: Wrench,
  money: Wallet,
  evidence: FolderOpen,
  handbook: BookOpen,
};

export function Modules() {
  return (
    <Section id="modules">
      <div className="max-w-container mx-auto flex flex-col items-center gap-6 sm:gap-16">
        <div className="flex flex-col items-center gap-4 text-center">
          <p className="label-mono text-brand">{t.eyebrow}</p>
          <h2 className="font-display max-w-[20ch] text-4xl sm:text-6xl">{t.title}</h2>
          <p className="text-muted-foreground max-w-[60ch] text-balance sm:text-lg">{t.lede}</p>
        </div>
        <div className="grid auto-rows-fr grid-cols-1 gap-0 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4">
          {t.items.map((item) => {
            const Icon = ICONS[item.key] ?? Layers;
            return (
              <Item key={item.key} className="glass-1 rounded-xl">
                <p className="label-mono text-muted-foreground">{item.kicker}</p>
                <ItemTitle className="flex items-center gap-2">
                  <ItemIcon>
                    <Icon className="size-5 stroke-1" />
                  </ItemIcon>
                  {item.title}
                </ItemTitle>
                <ItemDescription>{item.description}</ItemDescription>
              </Item>
            );
          })}
        </div>
      </div>
    </Section>
  );
}
