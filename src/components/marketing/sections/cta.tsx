import { Reveal } from "@/components/motion/reveal";
import { WordReveal } from "@/components/motion/word-reveal";
import { BetaForm } from "@/components/marketing/beta-form";
import { Ribbon } from "@/components/marketing/ribbon";
import { Panel } from "@/components/marketing/ui/panel";
import { messages } from "@/lib/messages";
import type { RegionOption } from "@/lib/regions";

const t = messages.marketing.beta;

/** Panel seven: the ribbon again, one line, the form. Not pinned: it can be taller than the screen. */
export function Cta({ regions }: { regions: RegionOption[] }) {
  return (
    <Panel id="beta" tone="black">
      <div className="absolute inset-0 opacity-70" aria-hidden="true">
        <Ribbon paused id="ribbon-cta" className="scale-x-[-1]" />
      </div>
      <div className="from-sidebar via-sidebar/60 absolute inset-0 bg-linear-to-t to-transparent" aria-hidden="true" />
      <div className="relative mx-auto grid w-full max-w-7xl flex-1 content-end gap-10 lg:grid-cols-12 lg:gap-16">
        <div className="lg:col-span-5">
          <WordReveal text={t.line} className="display-caps text-[clamp(3rem,8vw,7rem)]" />
        </div>
        <Reveal delay={0.1} className="w-full lg:col-span-7">
          <BetaForm regions={regions} />
        </Reveal>
      </div>
    </Panel>
  );
}
