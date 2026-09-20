"use client";

import { Download } from "lucide-react";
import { useEffect, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Section } from "@/components/workspace/row";
import { Pill, Who } from "@/components/workspace/status";
import { toCsv, useAiLog } from "@/lib/ai/log";
import { fill, messages } from "@/lib/messages";
import { useSeason } from "@/lib/season/store";

const t = messages.screens.team.ai;

/**
 * The AI Assistance and Verification Log (SPEC §9.4), kept in the seven columns the competition's
 * template uses and exported in that order, because a team attaches it to the portfolio and a
 * missing one where AI was used can be treated as a transparency breach.
 */
export function AiLogSection({ children }: { children?: React.ReactNode }) {
  const season = useSeason((state) => state.season);
  const entries = useAiLog((state) => state.entries);
  const ready = useAiLog((state) => state.ready);
  const hydrate = useAiLog((state) => state.hydrate);
  useEffect(() => {
    if (!ready) hydrate();
  }, [ready, hydrate]);
  const nameOf = useMemo(() => (id: string | null) => season.members.find((member) => member.id === id)?.name ?? "", [season.members]);
  const incomplete = entries.filter((entry) => !entry.verified.trim()).length;

  function download() {
    const blob = new Blob([toCsv(entries, nameOf)], { type: "text/csv;charset=utf-8" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `${season.team.name.replace(/\s+/g, "-").toLowerCase()}-ai-log.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
  }

  return (
    <>
      {children}
      <Section
        label={t.title}
        count={entries.length}
        action={
          <Button variant="outline" size="xs" disabled={entries.length === 0} onClick={download}>
            <Download />
            {t.export}
          </Button>
        }
      >
        <p className="text-muted-foreground px-2 pt-1 pb-2 text-xs leading-relaxed">{t.note}</p>
        {entries.length === 0 ? (
          <p className="text-muted-foreground px-2 pb-3 text-sm">{t.empty}</p>
        ) : (
          <ul className="flex flex-col">
            {entries.map((entry) => (
              <li key={entry.id} className="row-item border-hairline flex items-start gap-2 border-b px-2 py-2 last:border-b-0">
                <span className="num text-muted-foreground w-20 shrink-0 text-[0.6875rem]">{entry.when.slice(0, 10)}</span>
                <span className="min-w-0 flex-1">
                  <span className="row-title block truncate">{entry.prompt}</span>
                  <span className="row-meta num block truncate">
                    {entry.area} · {entry.tool}
                    {entry.verified ? ` · ${entry.verified}` : ""}
                  </span>
                </span>
                {entry.used ? <Pill tone={entry.used === "discarded" ? "muted" : "brand"}>{messages.screens.car.engineer.howUsed[entry.used]}</Pill> : <Pill tone="warn">{t.columns.used}</Pill>}
                {entry.memberId ? <Who name={nameOf(entry.memberId)} /> : null}
              </li>
            ))}
          </ul>
        )}
        <p className={incomplete > 0 ? "text-warn px-2 pt-2 pb-1 text-xs" : "text-muted-foreground/70 px-2 pt-2 pb-1 text-xs"}>{incomplete > 0 ? fill(t.incomplete, { count: incomplete }) : t.rule}</p>
      </Section>
    </>
  );
}
