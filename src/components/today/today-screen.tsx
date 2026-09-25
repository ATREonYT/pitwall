"use client";

import { UserPlus } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { WorkCard } from "@/components/build/work-card";
import { AskEngineer } from "@/components/today/ask-engineer";
import { TeamFeed } from "@/components/today/catch-up";
import { NeedsYou } from "@/components/today/needs-you";
import { NextMove } from "@/components/today/next-move";
import { SeasonCard } from "@/components/today/season-card";
import { WeekCard } from "@/components/today/week-card";
import { GettingStarted, useSetupOpen } from "@/components/tour/getting-started";
import { HeadStart } from "@/components/plan/head-start";
import { PageHeader } from "@/components/workspace/page-header";
import { messages } from "@/lib/messages";
import { headStart } from "@/lib/season/plan";
import { useSeason } from "@/lib/season/store";
import { useUi } from "@/lib/season/ui-store";
import { cn } from "@/lib/utils";

const t = messages.screens.today;
const w = messages.workspace;

/**
 * Today (SPEC §4.2) answers two questions and stops: what should I do now, and is anything wrong.
 * Five modules, fitting one laptop screen: the next move, what needs you, where the season stands,
 * the team, and the race engineer. Everything else lives in its own section. A new team sees its
 * setup list where the team feed will be, and nothing else asks to be started. Race and pitch
 * figures, charts and tips stay in Race, Pitch and the parts they belong to.
 *
 * A teacher writes nothing and asks the engineer nothing, so theirs leads with the team's week.
 */
export function TodayScreen({ className }: { className?: string }) {
  const season = useSeason((state) => state.season);
  const open = useUi((state) => state.open);
  const setup = useSetupOpen();
  const role = season.members.find((member) => member.id === season.me)?.role ?? "member";
  const teacher = role === "teacher";
  const inSession = season.sessions.some((session) => session.memberId === season.me);
  // A team in its first weeks with long-lead steps still to plan sees how to get ahead of them. Once
  // shown it stays for the visit, so planning them from here shows where they landed.
  const early = !teacher && season.team.week <= 4 && headStart(season).some((item) => item.status === "missing");
  const [keptFor, setKeptFor] = useState<string | null>(null);
  if (early && keptFor !== season.team.id) setKeptFor(season.team.id);

  return (
    <div className={cn("today-screen flex flex-col", className)}>
      <PageHeader
        title={t.title}
        subtitle={t.blurb}
        example
        actions={
          role === "manager" ? (
            <Button variant="outline" size="sm" onClick={() => open({ kind: "assign" })} aria-label={w.assign.button}>
              <UserPlus />
              <span className="hidden lg:inline">{w.assign.button}</span>
            </Button>
          ) : null
        }
      />

      <div className="gutter grid gap-(--screen-gap) px-4 py-4 md:px-6 md:py-5 xl:grid-cols-[minmax(0,1.7fr)_minmax(20rem,1fr)] 2xl:grid-cols-[minmax(0,2fr)_minmax(22rem,1fr)]">
        <div className="flex min-w-0 flex-col gap-(--screen-gap)">
          {teacher ? (
            <WeekCard />
          ) : (
            <>
              {/* A stint under way is the "now"; the next move waits under it. */}
              {inSession ? <WorkCard compact /> : null}
              <NextMove />
              {keptFor === season.team.id ? <HeadStart folded /> : null}
            </>
          )}
          <NeedsYou />
          {teacher || inSession ? null : <WorkCard compact />}
        </div>

        <div className="flex min-w-0 flex-col gap-(--screen-gap)">
          <SeasonCard />
          {setup && !teacher ? <GettingStarted /> : <TeamFeed />}
          {teacher ? null : <AskEngineer />}
        </div>
      </div>
    </div>
  );
}
