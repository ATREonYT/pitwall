"use client";

import { BookOpen, Copy, GraduationCap, RefreshCw, ScrollText, Share2, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Meter } from "@/components/workspace/stat";
import { PageHeader } from "@/components/workspace/page-header";
import { Row, Screen, Section } from "@/components/workspace/row";
import { Pill, Who } from "@/components/workspace/status";
import { fill, messages } from "@/lib/messages";
import { OVERLOAD_HOURS_PER_WEEK, isOpen, workload } from "@/lib/season/derive";
import { useSeason } from "@/lib/season/store";
import { cn } from "@/lib/utils";

const t = messages.screens.team;
const roles = messages.topbar.roles;

/** Team (SPEC §4.8) on the season: members with their load and last check-in, invite, teacher, handbook, AI log. */
export function TeamScreen() {
  const season = useSeason((state) => state.season);
  const load = workload(season);
  const limit = OVERLOAD_HOURS_PER_WEEK * 2;
  return (
    <div className="flex flex-col">
      <PageHeader
        title={t.title}
        example
        actions={
          <Button size="sm">
            <UserPlus />
            {t.teacherInvite}
          </Button>
        }
      />
      <Screen>
      <Section label={t.invite}>
        <div className="flex flex-wrap items-center gap-4 px-3 py-3">
          <span className="num text-[26px] leading-none font-semibold tracking-[0.3em]">H7K2QX</span>
          <div className="ml-auto flex items-center gap-1">
            <Button variant="ghost" size="xs"><Copy />{t.copy}</Button>
            <Button variant="ghost" size="xs"><Share2 />{t.share}</Button>
            <Button variant="ghost" size="xs"><RefreshCw />{t.regenerate}</Button>
          </div>
        </div>
      </Section>
      <Section label={t.members} count={season.members.length}>
        {season.members.map((member) => {
          const openTasks = season.tasks.filter((task) => task.assigneeId === member.id && isOpen(task)).length;
          const last = season.checkins.filter((checkin) => checkin.memberId === member.id).sort((a, b) => b.week - a.week)[0];
          const hours = load.rows.find((row) => row.member.id === member.id)?.hours ?? 0;
          return (
            <Row
              key={member.id}
              leading={<Who name={member.name} />}
              title={
                <>
                  {member.name}
                  {member.id === season.me ? <span className="text-muted-foreground ml-2 text-xs font-normal">{t.you}</span> : null}
                </>
              }
              meta={`${member.email} · ${fill(t.tasks, { count: openTasks })} · ${last ? fill(t.lastCheckin, { week: last.week }) : t.noCheckin}`}
              size="tall"
              trailing={
                <>
                  <span className="hidden w-32 flex-col gap-1 sm:flex">
                    <Meter value={hours} max={limit} tone={hours > limit ? "danger" : "brand"} />
                    <span className={cn("num text-[10px]", hours > limit ? "text-danger" : "text-muted-foreground")}>
                      {Math.round(hours * 10) / 10} / {limit} h
                    </span>
                  </span>
                  <Pill tone={member.role === "manager" ? "brand" : "muted"}>{roles[member.role]}</Pill>
                </>
              }
              href={member.id === season.me ? "/app/plan?tab=board&filter=mine" : "/app/plan?tab=workload"}
            />
          );
        })}
      </Section>
      <Section label={t.teacher}>
        <Row leading={<GraduationCap className="text-muted-foreground size-4" aria-hidden="true" />} title="teacher@example.com" meta={t.teacherNote} size="tall" trailing={<Pill tone="warn">{t.pending}</Pill>} />
      </Section>
      <Section label={t.handbook}>
        <Row leading={<BookOpen className="text-muted-foreground size-4" aria-hidden="true" />} title={t.handbook} meta="CNC: toolpath tp-3 failed at the rear wing root. Fix: slower plunge, 0.6 mm stepover." />
        <Row leading={<ScrollText className="text-muted-foreground size-4" aria-hidden="true" />} title={t.aiLog} />
      </Section>
      </Screen>
    </div>
  );
}
