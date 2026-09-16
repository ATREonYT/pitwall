"use client";

import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { siteConfig } from "@/config/site";
import { cn } from "@/lib/utils";
import { fill, messages } from "@/lib/messages";

const t = messages.marketing;

type Phase = { kind: "formation" } | { kind: "light"; n: number } | { kind: "go" };

/**
 * The prototype's start-lights sequence and example timing board, rendered inside the
 * template's mockup frame. Honours prefers-reduced-motion by jumping to "lights out".
 */
export function HeroPreview() {
  const [phase, setPhase] = useState<Phase>({ kind: "formation" });
  const [run, setRun] = useState(0);
  const [days, setDays] = useState<number | null>(null);

  useEffect(() => {
    setDays(Math.max(0, Math.ceil((new Date(siteConfig.exampleDeadline).getTime() - Date.now()) / 864e5)));
  }, []);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      setPhase({ kind: "go" });
      return;
    }
    const timers: number[] = [];
    setPhase({ kind: "formation" });
    const start = 600;
    for (let i = 0; i < 5; i++) timers.push(window.setTimeout(() => setPhase({ kind: "light", n: i + 1 }), start + i * 900));
    const hold = start + 5 * 900 + 400 + Math.round(Math.random() * 900);
    timers.push(window.setTimeout(() => setPhase({ kind: "go" }), hold));
    return () => timers.forEach(clearTimeout);
  }, [run]);

  const lit = phase.kind === "light" ? phase.n : 0;
  const status =
    phase.kind === "go" ? t.lights.go : phase.kind === "light" ? fill(t.lights.light, { n: phase.n }) : t.lights.formation;

  return (
    <div className="bg-background flex w-full flex-col gap-6 p-4 text-left sm:p-8">
      <div className="flex flex-col items-center gap-3" aria-hidden="true">
        <div className="bg-accent border-border h-2 w-full max-w-[520px] rounded-sm border" />
        <div className="-mt-1 flex gap-3 sm:gap-6">
          {Array.from({ length: 5 }, (_, i) => (
            <div key={i} className="border-border bg-card flex flex-col gap-2 rounded-b-lg border border-t-0 px-2 pt-2 pb-3">
              {[0, 1].map((lamp) => (
                <div
                  key={lamp}
                  className={cn(
                    "size-7 rounded-full border-2 transition-[background-color,box-shadow] duration-150 sm:size-12",
                    i < lit ? "bg-danger border-danger/60 shadow-[0_0_18px_4px] shadow-danger/60" : "bg-danger-dim border-danger-dim",
                  )}
                />
              ))}
            </div>
          ))}
        </div>
      </div>
      <div className="flex items-center justify-center gap-3">
        <span className={cn("size-2 rounded-full", phase.kind === "go" ? "bg-ok shadow-[0_0_10px] shadow-ok" : "bg-muted-foreground")} />
        <span role="status" className={cn("label-mono", phase.kind === "go" ? "text-ok" : "text-muted-foreground")}>
          {status}
        </span>
        {phase.kind === "go" ? (
          <Button variant="outline" size="xs" onClick={() => setRun((n) => n + 1)}>
            {t.lights.replay}
          </Button>
        ) : null}
      </div>
      <div role="table" aria-label={t.board.label} className="border-border overflow-hidden rounded-lg border">
        <div role="row" className="bg-card text-muted-foreground label-mono grid grid-cols-[36px_1fr_auto] items-center gap-3 px-3 py-2 sm:grid-cols-[52px_1fr_auto_auto]">
          <span>{t.board.pos}</span>
          <span>{t.board.milestone}</span>
          <span className="hidden sm:block">{t.board.due}</span>
          <span>{t.board.status}</span>
        </div>
        {t.board.rows.map((row, index) => (
          <div
            key={row.name}
            role="row"
            className="border-border grid grid-cols-[36px_1fr_auto] items-center gap-3 border-t px-3 py-2.5 text-sm sm:grid-cols-[52px_1fr_auto_auto]"
          >
            <span className="num text-muted-foreground text-xs">{String(index + 1).padStart(2, "0")}</span>
            <span className="min-w-0">
              <span className="block truncate font-semibold">{row.name}</span>
              <span className="text-muted-foreground block truncate text-xs">{row.owner}</span>
            </span>
            <span className="num hidden text-xs sm:block">{row.due}</span>
            <Badge
              variant="outline"
              className={cn(
                "num uppercase",
                row.tone === "ok" && "bg-ok-dim text-ok border-transparent",
                row.tone === "warn" && "bg-warn-dim text-warn border-transparent",
                row.tone === "danger" && "bg-danger-dim text-danger border-transparent",
              )}
            >
              {row.status.includes("{days}") ? fill(row.status, { days: days ?? "—" }) : row.status}
            </Badge>
          </div>
        ))}
      </div>
    </div>
  );
}
