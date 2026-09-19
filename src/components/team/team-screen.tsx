"use client";

import { BookOpen, Check, Copy, GraduationCap, RefreshCw, ScrollText, Share2, UserPlus } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/workspace/page-header";
import { Row, Screen, Section } from "@/components/workspace/row";
import { Meter } from "@/components/workspace/stat";
import { Pill, Who } from "@/components/workspace/status";
import { messages } from "@/lib/messages";
import { OVERLOAD_HOURS_PER_WEEK, isOpen, workload } from "@/lib/season/derive";
import { useSeason } from "@/lib/season/store";
import { cn } from "@/lib/utils";

const t = messages.screens.team;
const roles = messages.topbar.roles;
const CODE = "H7K2QX";

/** Team (SPEC §4.8): who is on it, how loaded they are, who can see what. */
export function TeamScreen() {
  const season = useSeason((state) => state.season);
  const load = workload(season);
  const limit = OVERLOAD_HOURS_PER_WEEK * 2;
  const [copied, setCopied] = useState(false);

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
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3 px-3 py-3">
            <div className="flex flex-col gap-1.5">
              <span className="num text-[1.875rem] leading-none font-semibold tracking-[0.28em]">{CODE}</span>
              <span className="text-muted-foreground text-xs">{t.inviteNote}</span>
            </div>
            <div className="ml-auto flex items-center gap-1">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  navigator.clipboard?.writeText(CODE).catch(() => {});
                  setCopied(true);
                  window.setTimeout(() => setCopied(false), 1600);
                }}
              >
                {copied ? <Check className="text-ok" /> : <Copy />}
                {copied ? t.copied : t.copy}
              </Button>
              <Button variant="ghost" size="sm">
                <Share2 />
                {t.share}
              </Button>
              <Button variant="ghost" size="sm">
                <RefreshCw />
                {t.regenerate}
              </Button>
            </div>
          </div>
        </Section>

        <section className="flex flex-col gap-2">
          <div className="flex h-6 items-center gap-2 px-1">
            <h2 className="label-mono text-muted-foreground">{t.members}</h2>
            <span className="num text-muted-foreground/70 text-xs">{season.members.length}</span>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            {season.members.map((member) => {
              const openTasks = season.tasks.filter((task) => task.assigneeId === member.id && isOpen(task)).length;
              const last = season.checkins.filter((checkin) => checkin.memberId === member.id).sort((a, b) => b.week - a.week)[0];
              const hours = load.rows.find((row) => row.member.id === member.id)?.hours ?? 0;
              const over = hours > limit;
              return (
                <article key={member.id} className="bg-panel border-border/50 hover:border-border/90 flex flex-col gap-3 rounded-xl border p-3.5 transition-colors">
                  <div className="flex items-start gap-3">
                    <Who name={member.name} className="size-9 text-xs" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-[0.875rem] font-medium">{member.name}</span>
                        {member.id === season.me ? <span className="text-muted-foreground text-xs">{t.you}</span> : null}
                      </div>
                      <div className="text-muted-foreground truncate text-xs">{member.email}</div>
                    </div>
                    <Pill tone={member.role === "manager" ? "brand" : "muted"}>{roles[member.role]}</Pill>
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <Figure label={t.openTasks} value={openTasks} />
                    <Figure label={t.checkedIn} value={last ? `W${last.week}` : "—"} tone={last && season.team.week - last.week > 1 ? "warn" : "default"} />
                    <div className="flex flex-col gap-1.5">
                      <span className="label-mono text-muted-foreground">{t.load}</span>
                      <span className={cn("num text-[0.9375rem] leading-none font-medium", over && "text-danger")}>
                        {Math.round(hours * 10) / 10}
                        <span className="text-muted-foreground text-xs"> / {limit} h</span>
                      </span>
                      <Meter value={hours} max={limit} tone={over ? "danger" : "brand"} className="h-1" />
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        <Section label={t.teacher}>
          <Row leading={<GraduationCap className="text-muted-foreground size-4" aria-hidden="true" />} title="teacher@example.com" meta={t.teacherNote} size="tall" trailing={<Pill tone="warn">{t.pending}</Pill>} />
        </Section>

        <Section label={t.handbook}>
          <Row leading={<BookOpen className="text-muted-foreground size-4" aria-hidden="true" />} title={t.handbook} meta={t.handbookNote} size="tall" />
          <Row leading={<ScrollText className="text-muted-foreground size-4" aria-hidden="true" />} title={t.aiLog} meta={t.aiLogNote} size="tall" />
        </Section>
      </Screen>
    </div>
  );
}

function Figure({ label, value, tone = "default" }: { label: string; value: string | number; tone?: "default" | "warn" }) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="label-mono text-muted-foreground">{label}</span>
      <span className={cn("num text-[0.9375rem] leading-none font-medium", tone === "warn" && "text-warn")}>{value}</span>
    </div>
  );
}
