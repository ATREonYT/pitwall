import { Mark } from "@/components/ui/wordmark";
import { Marquee } from "@/components/marketing/ui/marquee";
import { messages } from "@/lib/messages";

const phrases = messages.marketing.marquee;

/** Two kinetic strips: solid brand band, then outlined type running the other way. */
export function MarqueeStrip() {
  return (
    <div aria-hidden="true" className="line-b overflow-hidden">
      <Marquee duration={38} className="bg-heat text-primary-foreground py-3">
        {phrases.map((phrase) => (
          <span key={phrase} className="font-display flex items-center gap-6 pr-6 text-2xl whitespace-nowrap sm:text-3xl">
            {phrase}
            <Mark className="size-5" />
          </span>
        ))}
      </Marquee>
      <Marquee duration={52} reverse className="py-3">
        {phrases.map((phrase) => (
          <span key={phrase} className="font-display text-outline-ink flex items-center gap-6 pr-6 text-2xl whitespace-nowrap opacity-60 sm:text-3xl">
            {phrase}
            <Mark className="text-foreground size-5 opacity-60" />
          </span>
        ))}
      </Marquee>
    </div>
  );
}
