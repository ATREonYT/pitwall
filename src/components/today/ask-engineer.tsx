"use client";

import { useState } from "react";
import { Bot } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Pill } from "@/components/workspace/status";
import { minMassG } from "@/lib/car/engineering";
import { fill, messages } from "@/lib/messages";
import { useSeason } from "@/lib/season/store";
import type { Season } from "@/lib/season/types";
import { teamRuleset } from "@/lib/spec/team";
import { useRouter } from "@/lib/workspace-navigation";

const a = messages.screens.today.ask;

/** Two questions worth asking about this team's newest car, from its own rules and version. */
export function engineerSuggestions(season: Season): string[] {
  const version = season.versions[0]?.name;
  if (!version) return [];
  const second = minMassG(teamRuleset(season)) !== null ? a.ballast : a.closest;
  return [fill(a.legal, { version }), fill(second, { version })];
}

/**
 * The race engineer from Today: a box to ask in, two questions drawn from the team's own car, and
 * nothing that pops up by itself. Asking opens the rules check on the newest version with the
 * question waiting to be sent, so nothing is spent until the person presses the button there.
 */
export function AskEngineer() {
  const season = useSeason((state) => state.season);
  const router = useRouter();
  const [question, setQuestion] = useState("");
  const suggestions = engineerSuggestions(season);
  const go = (text: string) => router.push(`/app/car?tab=spec&ask=${encodeURIComponent(text.trim().slice(0, 500))}`);

  return (
    <section aria-labelledby="ask-engineer-title" className="bg-panel border-border/50 flex flex-col gap-3 rounded-xl border px-4 py-4">
      <div className="flex items-center gap-2">
        <Bot className="text-muted-foreground size-4" aria-hidden="true" />
        <h2 id="ask-engineer-title" className="col-head">
          {a.title}
        </h2>
        <Pill tone="muted" className="ml-auto">
          {a.label}
        </Pill>
      </div>
      <form
        className="flex gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          if (question.trim().length >= 3) go(question);
        }}
      >
        <input value={question} onChange={(event) => setQuestion(event.target.value)} placeholder={a.placeholder} aria-label={a.title} maxLength={500} className="border-border/60 focus-visible:border-brand h-9 min-w-0 flex-1 rounded-lg border bg-transparent px-3 text-sm outline-none placeholder:text-muted-foreground/60" />
        <Button type="submit" size="sm" className="h-9" disabled={question.trim().length < 3}>
          {a.submit}
        </Button>
      </form>
      {suggestions.length > 0 ? (
        <ul className="flex flex-col gap-1">
          {suggestions.map((suggestion) => (
            <li key={suggestion}>
              <button type="button" onClick={() => setQuestion(suggestion)} className="text-muted-foreground hover:text-foreground hover:bg-accent/60 -mx-2 w-[calc(100%+1rem)] rounded-lg px-2 py-1.5 text-left text-[0.8125rem] transition-colors">
                {suggestion}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      <p className="text-muted-foreground text-xs text-pretty">{a.note}</p>
    </section>
  );
}
