"use client";

import { Section } from "@/components/workspace/row";
import { fill, messages } from "@/lib/messages";
import { coverGaps, JOBS } from "@/lib/season/jobs";
import { useSeason } from "@/lib/season/store";
import type { Id, TeamJob } from "@/lib/season/types";
import { isObserver } from "@/lib/season/roles";

const t = messages.screens.team.jobs;

/**
 * The five jobs, who holds each and who could step in. A manager hands them out; everyone sees
 * the gaps, because a job with no backup is the one that stops when its holder is away.
 */
export function JobsSection() {
  const season = useSeason((state) => state.season);
  const setJobCover = useSeason((state) => state.setJobCover);
  const people = season.members.filter((member) => !isObserver(member.role));
  const editable = season.members.find((member) => member.id === season.me)?.role === "manager";
  const gaps = coverGaps(season.cover, season.members);
  const held = JOBS.length - gaps.unheld.length;
  const name = (id: Id) => season.members.find((member) => member.id === id)?.name ?? "";
  const list = (jobs: TeamJob[]) => jobs.map((job) => t.names[job].toLowerCase()).join(", ");
  const select = (job: TeamJob, field: "holderId" | "backupId", value: Id | null, label: string) => (
    <select
      aria-label={`${t.names[job]}: ${label}`}
      value={value ?? ""}
      disabled={!editable}
      onChange={(event) => setJobCover(job, { [field]: event.target.value || null })}
      className="border-border/60 text-foreground focus-visible:border-brand h-7 min-w-0 rounded-md border bg-transparent px-1.5 text-xs outline-none disabled:opacity-70"
    >
      <option value="">{t.nobody}</option>
      {people.map((member) => (
        <option key={member.id} value={member.id}>
          {member.name}
        </option>
      ))}
    </select>
  );

  return (
    <Section label={t.title} action={<span className="num text-muted-foreground text-[0.75rem]">{fill(t.count, { held })}</span>}>
      <p className="text-muted-foreground px-2 pt-1 pb-1 text-xs text-pretty">{t.note}</p>
      <div className="text-muted-foreground hidden grid-cols-[minmax(0,1fr)_9rem_9rem] gap-3 px-3 py-1 sm:grid">
        <span className="col-head" />
        <span className="col-head">{t.holder}</span>
        <span className="col-head">{t.backup}</span>
      </div>
      {season.cover.map((entry) => (
        <div key={entry.job} className="row-item hover:bg-accent/40 grid grid-cols-2 items-center gap-x-3 gap-y-1.5 px-3 py-2 sm:grid-cols-[minmax(0,1fr)_9rem_9rem]">
          <span className="col-span-2 flex min-w-0 flex-col sm:col-span-1">
            <span className="row-title">{t.names[entry.job]}</span>
            <span className="text-muted-foreground text-xs text-pretty">{t.owns[entry.job]}</span>
          </span>
          {select(entry.job, "holderId", entry.holderId, t.holder)}
          {select(entry.job, "backupId", entry.backupId, t.backup)}
        </div>
      ))}
      <ul className="flex flex-col gap-1 px-2 pt-1 pb-2 text-xs">
        {gaps.unheld.length > 0 ? <li className="text-warn text-pretty">{fill(t.unheld, { jobs: list(gaps.unheld) })}</li> : null}
        {gaps.noBackup.length > 0 ? <li className="text-warn text-pretty">{fill(t.noBackup, { jobs: list(gaps.noBackup) })}</li> : null}
        {gaps.same.map((entry) => (
          <li key={entry.job} className="text-muted-foreground">
            {fill(t.same, { name: name(entry.memberId), job: t.names[entry.job].toLowerCase() })}
          </li>
        ))}
        {gaps.unheld.length === 0 && gaps.noBackup.length === 0 ? <li className="text-ok">{t.covered}</li> : null}
        {!editable ? <li className="text-muted-foreground">{t.managersOnly}</li> : null}
      </ul>
    </Section>
  );
}
