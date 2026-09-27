"use client";

import { UserPlus } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { WorkCard } from "@/components/build/work-card";
import { NeedsYou } from "@/components/today/needs-you";
import { NextMove } from "@/components/today/next-move";
import { RacePulse } from "@/components/today/race-pulse";
import { SeasonLine } from "@/components/today/season-card";
import { ShareApprovals } from "@/components/share/approvals";
import { WeekCard } from "@/components/today/week-card";
import { GettingStarted, useSetupOpen } from "@/components/tour/getting-started";
import { HeadStart } from "@/components/plan/head-start";
import { PageHeader } from "@/components/workspace/page-header";
import { messages } from "@/lib/messages";
import { headStart } from "@/lib/season/plan";
import { useSeason } from "@/lib/season/store";
import { useUi } from "@/lib/season/ui-store";
import { cn } from "@/lib/utils";
import { isObserver } from "@/lib/season/roles";

const t = messages.screens.today;
const w = messages.workspace;

/**
 * Today (SPEC §4.2) answers two questions and stops: what should I do now, and is anything wrong.
 * One column: where the season and the race stand, a line each, the next move, which leads the screen, and the
 * three things most in need of this person, most pressing first. A new team's setup list follows
 * until it is done, and is gone once it is. The race engineer is a press away on every screen
 * (the Ask button and search), and the team's latest news lives with the people.
 *
 * A teacher writes nothing and asks the engineer nothing, so theirs leads with the team's week.
 */
export function TodayScreen({ className }: { className?: string }) {
  const season = useSeason((state) => state.season);
  const open = useUi((state) => state.open);
  const setup = useSetupOpen();
  const role = season.members.find((member) => member.id === season.me)?.role ?? "member";
  const teacher = isObserver(role);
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
        actions={
          role === "manager" ? (
            <Button variant="outline" size="sm" onClick={() => open({ kind: "assign" })} aria-label={w.assign.button}>
              <UserPlus />
              <span className="hidden lg:inline">{w.assign.button}</span>
            </Button>
          ) : null
        }
      />

      {/* One column, in line with the title: the day's work reads down, not across. */}
      <div className="gutter px-4 py-4 md:px-6 md:py-5">
        <div className="flex max-w-3xl flex-col gap-(--screen-gap)">
          <div className="flex flex-col gap-2">
            <SeasonLine />
            <RacePulse />
          </div>
          {teacher ? (
            <>
              <ShareApprovals />
              <WeekCard />
            </>
          ) : (
            <>
              {/* A stint under way is the "now"; the next move waits under it. */}
              {inSession ? <WorkCard compact /> : null}
              <NextMove />
              {keptFor === season.team.id ? <HeadStart folded /> : null}
            </>
          )}
          <NeedsYou />
          {setup && !teacher ? <GettingStarted /> : null}
        </div>
      </div>
    </div>
  );
}
