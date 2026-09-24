"use client";

import { BookOpen, Check, Copy, GraduationCap, Palette, RefreshCw, ScrollText, Share2, UserPlus } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { QuickDialog } from "@/components/workspace/quick-dialog";
import { Due } from "@/components/workspace/due";
import { PageHeader } from "@/components/workspace/page-header";
import { Row, Section, SplitScreen } from "@/components/workspace/row";
import { Meter } from "@/components/workspace/stat";
import { Pill, Who } from "@/components/workspace/status";
import { fill, messages } from "@/lib/messages";
import { OVERLOAD_HOURS_PER_WEEK, isOpen, nextTasksFor, workload } from "@/lib/season/derive";
import { useSeason } from "@/lib/season/store";
import { useUi } from "@/lib/season/ui-store";
import { useIdentity } from "@/lib/team/identity";
import { TeamMark } from "@/components/workspace/team-mark";
import { AiLogSection } from "@/components/team/ai-log";
import { PlanSection } from "@/components/billing/plan-section";
import { cn } from "@/lib/utils";

const t = messages.screens.team;
const w = messages.workspace;
const roles = messages.topbar.roles;

/**
 * Team (SPEC §4.8). It leads with the team itself — the name, the code that lets someone in, and how
 * much the four of them are carrying — and then gives each person a card that says what they do,
 * not only what they are allowed to edit.
 */
export function TeamScreen() {
  const regenerateCode = useSeason((state) => state.regenerateCode);
  const inviteTeacher = useSeason((state) => state.inviteTeacher);
  const season = useSeason((state) => state.season);
  const load = workload(season);
  const perPerson = OVERLOAD_HOURS_PER_WEEK * 2;
  const capacity = perPerson * season.members.length;
  const committed = load.rows.reduce((total, row) => total + row.hours, 0);
  const openWork = season.tasks.filter(isOpen).length;
  const [copied, setCopied] = useState(false);
  const open = useUi((state) => state.open);
  const identityName = useIdentity((state) => state.name);
  const teamName = identityName ?? season.team.name;
  const isManager = season.members.find((member) => member.id === season.me)?.role === "manager";

  return (
    <div className="flex flex-col">
      <PageHeader
        title={t.title}
        subtitle={t.blurb}
        example
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => open({ kind: "identity" })} aria-label={w.identity.button}>
              <Palette />
              <span className="hidden lg:inline">{w.identity.button}</span>
            </Button>
            {isManager ? (
              <Button variant="outline" size="sm" onClick={() => open({ kind: "assign" })} aria-label={w.assign.button}>
                <UserPlus />
                <span className="hidden lg:inline">{w.assign.button}</span>
              </Button>
            ) : null}
            <QuickDialog
              trigger={
            <Button size="sm" aria-label={t.teacherInvite}>
              <GraduationCap />
              <span className="hidden sm:inline">{t.teacherInvite}</span>
            </Button>
              }
              title={t.teacherDialog.title}
              description={t.teacherDialog.body}
              fields={[{ key: "email", label: t.teacherDialog.email, type: "email", required: true }]}
              submit={t.teacherDialog.submit}
              onSubmit={(values) => {
                const email = values.email!.trim().toLowerCase();
                if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return messages.workspace.quick.invalidEmail;
                inviteTeacher(email);
              }}
              success={(values) => fill(t.teacherDialog.sent, { email: values.email!.trim().toLowerCase() })}
            />          </>
        }
      />

      <div className="gutter px-4 pt-4 md:px-6 md:pt-5">
        <div className="bg-panel border-border/50 flex flex-col gap-5 rounded-xl border p-5 lg:flex-row lg:items-center lg:gap-8">
          <div className="flex min-w-0 items-center gap-4">
            <TeamMark prefix={season.team.prefix} className="size-14 text-[1.0625rem]" rounded="rounded-2xl" />
            <div className="flex min-w-0 flex-col gap-1.5">
              <h2 className="metric truncate">{teamName}</h2>
              <div className="text-muted-foreground flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
                <span className="text-foreground/75 font-medium">{season.team.className}</span>
                <span aria-hidden="true">·</span>
                <span>{fill(t.weekOf, { week: season.team.week, total: season.team.totalWeeks })}</span>
                <span aria-hidden="true">·</span>
                <span className="num">{fill(t.prefixNote, { prefix: `${season.team.prefix}-12` })}</span>
              </div>
            </div>
          </div>

          <div className="lg:ml-auto flex flex-wrap items-end gap-x-8 gap-y-4">
            <Figure label={t.peopleLabel} value={season.members.length} big />
            <Figure label={t.openTasks} value={openWork} big />
            <div className="flex min-w-[11rem] flex-col gap-2">
              <span className="col-head">{t.capacity}</span>
              <span className="metric-sm">
                {Math.round(committed)}
                <span className="text-muted-foreground font-normal"> / {capacity} h</span>
              </span>
              <Meter value={committed} max={capacity} tone={committed > capacity ? "danger" : "brand"} className="h-1" />
            </div>
          </div>
        </div>
      </div>

      <SplitScreen
        main={
          <section className="flex flex-col gap-2">
            <div className="flex h-7 items-center gap-2.5 px-1">
              <h2 className="section-title">{t.roster}</h2>
              <span className="num bg-accent/70 text-muted-foreground rounded-full px-1.5 py-0.5 text-[0.6875rem] font-medium">{season.members.length}</span>
              <span className="text-muted-foreground ml-auto hidden text-xs sm:inline">{t.rosterNote}</span>
            </div>
            <div className="grid gap-2.5 sm:grid-cols-2">
              {season.members.map((member) => {
                const openTasks = season.tasks.filter((task) => task.assigneeId === member.id && isOpen(task)).length;
                const last = season.checkins.filter((checkin) => checkin.memberId === member.id).sort((a, b) => b.week - a.week)[0];
                const stale = last ? season.team.week - last.week > 1 : true;
                const hours = load.rows.find((row) => row.member.id === member.id)?.hours ?? 0;
                const next = nextTasksFor(season, member.id)[0];
                const over = hours > perPerson;
                return (
                  <article key={member.id} className="bg-panel border-border/50 hover:border-border/90 flex flex-col gap-4 rounded-xl border p-4 transition-colors">
                    <div className="flex items-start gap-3">
                      <Who name={member.name} className="size-10 text-[0.8125rem]" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline gap-2">
                          <span className="metric-sm truncate">{member.name}</span>
                          {member.id === season.me ? <span className="text-muted-foreground text-[0.6875rem] font-medium">{t.you}</span> : null}
                        </div>
                        <div className="text-foreground/70 truncate text-xs font-medium">{member.job}</div>
                        <a href={`mailto:${member.email}`} className="text-muted-foreground hover:text-foreground block truncate text-xs">{member.email}</a>
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-1.5">
                        <Pill tone={member.role === "manager" ? "brand" : "muted"}>{roles[member.role]}</Pill>
                        {isManager && member.id !== season.me ? (
                          <Button variant="ghost" size="xs" className="text-brand-foreground -mr-1.5" onClick={() => open({ kind: "assign", memberId: member.id })}>
                            {t.giveWork}
                          </Button>
                        ) : null}
                      </div>
                    </div>
                    <div className="border-hairline flex items-center gap-2 border-t pt-3">
                      <span className="col-head shrink-0">{t.nextUp}</span>
                      {next ? (
                        <>
                          <span className="num text-muted-foreground shrink-0 text-xs">{next.key}</span>
                          <span className="truncate text-xs">{next.title}</span>
                          <Due days={next.dueInDays} done={false} className="ml-auto shrink-0" />
                        </>
                      ) : (
                        <span className="text-muted-foreground/60 text-xs">{t.nothingNext}</span>
                      )}
                    </div>
                    <div className="grid grid-cols-3 items-end gap-3">
                      <Figure label={t.openTasks} value={openTasks} />
                      <Figure label={t.checkedIn} value={last ? fill(t.weekShort, { week: last.week }) : t.never} tone={stale ? "warn" : "default"} />
                      <div className="flex flex-col gap-1.5">
                        <span className="col-head">{t.load}</span>
                        <span className={cn("metric-sm", over && "text-danger")}>
                          {Math.round(hours * 10) / 10}
                          <span className="text-muted-foreground font-normal"> h</span>
                        </span>
                        <Meter value={hours} max={perPerson} tone={over ? "danger" : "brand"} className="h-1" />
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        }
        rail={
          <>
            <Section label={t.code}>
              <div className="flex flex-col gap-3 px-3 py-3">
                <span className="num text-[1.75rem] leading-none font-semibold tracking-[0.3em]">{season.team.inviteCode}</span>
                <span className="text-muted-foreground text-xs">{t.inviteNote}</span>
                <div className="flex flex-wrap items-center gap-1">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      navigator.clipboard?.writeText(season.team.inviteCode).catch(() => {});
                      setCopied(true);
                      window.setTimeout(() => setCopied(false), 1600);
                    }}
                  >
                    {copied ? <Check className="text-ok" /> : <Copy />}
                    {copied ? t.copied : t.copy}
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={async () => {
                      const text = fill(t.shareText, { team: season.team.name, code: season.team.inviteCode });
                      try {
                        if (navigator.share) await navigator.share({ title: season.team.name, text });
                        else {
                          await navigator.clipboard?.writeText(text);
                          toast.success(t.shared);
                        }
                      } catch {
                        // Closing the share sheet is not an error.
                      }
                    }}
                  >
                    <Share2 />
                    {t.share}
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => toast.success(fill(t.regenerated, { code: regenerateCode() }))}>
                    <RefreshCw />
                    {t.regenerate}
                  </Button>
                </div>
              </div>
            </Section>

            <Section label={t.teacher}>
              {season.teacherInvites.length === 0 ? (
                <div className="flex items-start gap-3 px-3 py-3">
                  <GraduationCap className="text-muted-foreground mt-0.5 size-4 shrink-0" aria-hidden="true" />
                  <div className="min-w-0 flex-1">
                    <div className="row-title">{t.teacherDialog.none}</div>
                    <p className="text-muted-foreground text-xs">{t.teacherNote}</p>
                  </div>
                </div>
              ) : (
                season.teacherInvites.map((invite) => (
                  <div key={invite.email} className="flex items-start gap-3 px-3 py-3">
                    <GraduationCap className="text-muted-foreground mt-0.5 size-4 shrink-0" aria-hidden="true" />
                    <div className="min-w-0 flex-1">
                      <a href={`mailto:${invite.email}`} className="row-title hover:text-foreground block truncate">{invite.email}</a>
                      <p className="text-muted-foreground text-xs">{fill(t.teacherDialog.invited, { when: invite.when })}</p>
                    </div>
                    <Pill tone="warn">{t.pending}</Pill>
                  </div>
                ))
              )}
            </Section>

            <PlanSection />

            <Section label={t.handbook}>
              <Row leading={<BookOpen className="text-muted-foreground size-4" aria-hidden="true" />} title={t.handbook} meta={t.handbookNote} size="tall" />
              <Row leading={<ScrollText className="text-muted-foreground size-4" aria-hidden="true" />} title={t.aiLog} meta={t.aiLogNote} size="tall" />
            </Section>
            <AiLogSection />
          </>
        }
      />
    </div>
  );
}

function Figure({ label, value, tone = "default", big = false }: { label: string; value: string | number; tone?: "default" | "warn"; big?: boolean }) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="col-head">{label}</span>
      <span className={cn(big ? "metric" : "metric-sm", tone === "warn" && "text-warn")}>{value}</span>
    </div>
  );
}
