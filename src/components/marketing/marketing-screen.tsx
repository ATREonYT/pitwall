"use client";

import { ChartColumn, Link2, Megaphone, Plus, Upload } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Callout } from "@/components/workspace/callout";
import { Row, Screen, Section } from "@/components/workspace/row";
import { Meter, Stat, StatStrip } from "@/components/workspace/stat";
import { Pill, Who } from "@/components/workspace/status";
import { ViewTab, ViewTabs } from "@/components/workspace/view-tabs";
import { beyondFollowers, byKind, cadence, engagementRate, growth, nudges, phaseProgress, sponsorDelivery } from "@/lib/marketing/insights";
import { QuickDialog } from "@/components/workspace/quick-dialog";
import { fill, messages } from "@/lib/messages";
import { memberById } from "@/lib/season/derive";
import { useSeason } from "@/lib/season/store";
import type { ChannelWeek, MarketingPhase, Post, PostKind, PostStatus } from "@/lib/season/types";
import { cn } from "@/lib/utils";

const t = messages.screens.marketing;
const w = messages.workspace;
const FOLLOWER_TARGET = 500;
const PHASES: MarketingPhase[] = ["awareness", "engagement", "sponsorship", "event"];
const KINDS: PostKind[] = ["build", "team", "sponsor", "event", "behind"];
const STATUSES: PostStatus[] = ["idea", "drafted", "scheduled", "posted"];

/**
 * Marketing (enterprise judging): the plan by phase and what has been achieved in it, the channel's
 * figures week by week with what they say, the posts as a calendar, and what every sponsor is owed.
 * Every insight is worked out from the numbers on this screen, so it can be checked by hand.
 */
export function MarketingScreen() {
  const season = useSeason((state) => state.season);
  const toggleObjective = useSeason((state) => state.toggleObjective);
  const addChannelWeek = useSeason((state) => state.addChannelWeek);
  const addPost = useSeason((state) => state.addPost);
  const setPostStatus = useSeason((state) => state.setPostStatus);
  const channel = season.marketing.channels[0];
  const phases = useMemo(() => phaseProgress(season), [season]);
  const done = season.marketing.objectives.filter((objective) => objective.done).length;
  const rate = useMemo(() => (channel ? growth(channel, FOLLOWER_TARGET) : null), [channel]);
  const pace = useMemo(() => (channel ? cadence(channel, season.marketing.cadence) : null), [channel, season.marketing.cadence]);
  const kinds = useMemo(() => byKind(season.marketing.posts), [season.marketing.posts]);
  const beyond = useMemo(() => beyondFollowers(season.marketing.posts), [season.marketing.posts]);
  const delivery = useMemo(() => sponsorDelivery(season), [season]);
  const next = useMemo(() => nudges(season, FOLLOWER_TARGET), [season]);
  const latest = channel?.weeks[channel.weeks.length - 1];
  const owedLine = (sponsorId: string) => {
    const entry = delivery.find((row) => row.sponsor.id === sponsorId);
    return entry ? fill(t.nudges.sponsorOwed, { name: entry.sponsor.name, count: entry.promised - entry.delivered }) : null;
  };

  return (
    <ViewTabs
      area="enterprise"
      title={t.title}
      subtitle={t.blurb}
      tabs={[
        { value: "progress", label: t.tabs.progress },
        { value: "channels", label: t.tabs.channels },
        { value: "posts", label: t.tabs.posts },
        { value: "sponsors", label: t.tabs.sponsors },
      ]}
      defaultValue="progress"
    >
      <ViewTab value="progress">
        <Screen>
          <StatStrip>
            <Stat label={t.objectives} value={`${done} / ${season.marketing.objectives.length}`} tone={done === season.marketing.objectives.length ? "ok" : "default"} />
            {rate ? <Stat label={t.channel.followers} value={String(rate.followers)} unit={rate.gained >= 0 ? `+${rate.gained}` : String(rate.gained)} tone="brand" /> : null}
            {latest ? <Stat label={t.channel.rate} value={`${Math.round(engagementRate(latest) * 100)}`} unit="%" /> : null}
            {pace ? <Stat label={t.posts.cadence} value={String(pace.actual)} unit={`/ ${pace.promised}`} tone={pace.actual >= pace.promised ? "ok" : "danger"} /> : null}
          </StatStrip>

          <div className="grid gap-(--screen-gap) xl:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)] [&>*]:min-w-0">
            <div className="flex flex-col gap-(--screen-gap)">
              {PHASES.map((phase) => {
                const progress = phases.find((entry) => entry.phase === phase)!;
                const items = season.marketing.objectives.filter((objective) => objective.phase === phase);
                return (
                  <Section key={phase} label={t.phases[phase]} action={<span className="num text-muted-foreground text-[0.6875rem]">{fill(t.done, { done: progress.done, total: progress.total })}</span>}>
                    <p className="text-muted-foreground px-2 pt-1 pb-2 text-xs">{t.phaseNotes[phase]}</p>
                    <Meter value={progress.done} max={Math.max(progress.total, 1)} tone={progress.done === progress.total ? "ok" : "brand"} className="mx-2 mb-2 h-1.5" />
                    {items.map((objective) => {
                      const owner = memberById(season, objective.ownerId);
                      return (
                        <Row
                          key={objective.id}
                          leading={<Checkbox id={objective.id} checked={objective.done} onCheckedChange={() => toggleObjective(objective.id)} className="size-4 rounded-[3px]" />}
                          title={<label htmlFor={objective.id} className={cn("cursor-pointer", objective.done && "text-muted-foreground line-through")}>{objective.title}</label>}
                          meta={`${t.measure}: ${objective.measure}`}
                          trailing={owner ? <Who name={owner.name} /> : <Pill tone="warn">{w.unassigned}</Pill>}
                        />
                      );
                    })}
                  </Section>
                );
              })}
            </div>

            <Section label={t.nudges.title}>
              {next.length === 0 ? (
                <p className="text-muted-foreground px-2 py-3 text-sm">{t.nudges.none}</p>
              ) : (
                <ul className="flex flex-col">
                  {next.map((nudge, index) => (
                    <li key={index} className="row-item border-hairline flex items-start gap-2 border-b px-2 py-2.5 text-sm last:border-b-0">
                      <Megaphone className="text-brand mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                      <span>
                        {nudge.kind === "cadence" ? fill(t.nudges.cadence, { weeks: nudge.weeks.join(", "), promised: season.marketing.cadence }) : null}
                        {nudge.kind === "sponsorOwed" ? owedLine(nudge.sponsorId) : null}
                        {nudge.kind === "bestKind" ? fill(t.nudges.bestKind, { kind: t.kinds[nudge.postKind] }) : null}
                        {nudge.kind === "target" ? fill(t.nudges.target, { weeks: nudge.weeks }) : null}
                        {nudge.kind === "unowned" ? (nudge.count === 1 ? t.nudges.unownedOne : fill(t.nudges.unowned, { count: nudge.count })) : null}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </Section>
          </div>
        </Screen>
      </ViewTab>

      <ViewTab value="channels">
        <Screen>
          {channel && rate && latest ? (
            <>
              <StatStrip>
                <Stat label={`${channel.name} · ${channel.handle}`} value={String(rate.followers)} unit={t.channel.followers.toLowerCase()} tone="brand" />
                <Stat label={t.channel.gained} value={`${rate.gained >= 0 ? "+" : ""}${rate.gained}`} />
                <Stat label={t.channel.perWeek} value={String(rate.perWeek)} />
                <Stat label={fill(t.channel.target, { target: FOLLOWER_TARGET })} value={rate.weeksToTarget === null ? t.channel.met : fill(t.channel.toTarget, { weeks: rate.weeksToTarget })} tone={rate.weeksToTarget === null ? "ok" : "default"} />
              </StatStrip>
              <div className="grid gap-(--screen-gap) xl:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)] [&>*]:min-w-0">
                <Section label={t.channel.weekly} flush>
                  <FollowerChart weeks={channel.weeks} target={FOLLOWER_TARGET} />
                  <div className="border-hairline grid grid-cols-[3rem_1fr_1fr_1fr_1fr] gap-2 border-t px-3 py-1.5">
                    {[t.channel.week, t.channel.followers, t.channel.reach, t.channel.posts, t.channel.rate].map((head) => (
                      <span key={head} className="col-head">{head}</span>
                    ))}
                  </div>
                  {[...channel.weeks].reverse().map((week) => (
                    <div key={week.week} className="row-item border-hairline num grid grid-cols-[3rem_1fr_1fr_1fr_1fr] gap-2 border-t px-3 py-1.5 text-xs">
                      <span className="text-muted-foreground">W{week.week}</span>
                      <span>{week.followers}</span>
                      <span>{week.reach}</span>
                      <span className={cn(week.posts < season.marketing.cadence && "text-warn")}>{week.posts}</span>
                      <span>{Math.round(engagementRate(week) * 100)} %</span>
                    </div>
                  ))}
                </Section>
                <div className="flex flex-col gap-(--screen-gap)">
                  <WeekForm nextWeek={(latest.week ?? 0) + 1} onSave={(week) => { addChannelWeek(channel.id, week); toast.success(fill(t.channel.saved, { week: week.week })); }} onImport={(weeks) => { for (const week of weeks) addChannelWeek(channel.id, week); toast.success(fill(t.channel.imported, { count: weeks.length })); }} />
                  <Section label={t.channel.connectTitle}>
                    <div className="flex flex-col gap-2 px-2 py-2">
                      <p className="text-muted-foreground text-xs leading-relaxed">{t.channel.connectNote}</p>
                      <Button variant="outline" size="xs" disabled className="self-start">
                        <Link2 />
                        {t.channel.connect}
                        <span className="text-muted-foreground">· {t.channel.connectSoon}</span>
                      </Button>
                    </div>
                  </Section>
                </div>
              </div>
            </>
          ) : (
            <Callout tone="warn">{t.channel.fromInsights}</Callout>
          )}
        </Screen>
      </ViewTab>

      <ViewTab value="posts">
        <Screen>
          <div className="grid gap-(--screen-gap) xl:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)] [&>*]:min-w-0">
            <Section
              label={t.posts.title}
              count={season.marketing.posts.length}
              action={<PostForm channelId={channel?.id ?? ""} onAdd={(post) => addPost(post)} />}
            >
              <p className="text-muted-foreground px-2 pt-1 pb-2 text-xs">{t.posts.note}</p>
              {[...season.marketing.posts]
                .sort((a, b) => a.dayOffset - b.dayOffset)
                .map((post) => {
                  const owner = memberById(season, post.ownerId);
                  const when = post.dayOffset === 0 ? t.posts.today : post.dayOffset > 0 ? fill(t.posts.inDays, { count: post.dayOffset }) : fill(t.posts.daysAgo, { count: -post.dayOffset });
                  return (
                    <div key={post.id} className="row-item border-hairline flex items-center gap-2 border-b px-2 py-2 last:border-b-0">
                      <span className="num text-muted-foreground w-20 shrink-0 text-[0.6875rem]">{when}</span>
                      <span className="min-w-0 flex-1">
                        <span className="row-title block truncate">{post.title}</span>
                        <span className="row-meta num block truncate">
                          {t.kinds[post.kind]}
                          {post.status === "posted" ? ` · ${post.reach !== undefined ? fill(t.posts.figures, { reach: post.reach, interactions: post.interactions ?? 0 }) : t.posts.noFigures}` : ""}
                          {post.status === "posted" && typeof post.nonFollowerPct === "number" ? ` · ${fill(t.posts.nonFollowers, { pct: post.nonFollowerPct })}` : ""}
                        </span>
                      </span>
                      {post.status === "posted" ? <PostFigures post={post} /> : null}
                      <select value={post.status} onChange={(event) => setPostStatus(post.id, event.target.value as PostStatus)} aria-label={t.posts.status} className="border-border/60 bg-panel num h-7 rounded-lg border px-1.5 text-[0.6875rem] outline-none focus-visible:border-brand">
                        {STATUSES.map((status) => (
                          <option key={status} value={status}>
                            {t.statuses[status]}
                          </option>
                        ))}
                      </select>
                      {owner ? <Who name={owner.name} /> : <Pill tone="warn">{t.posts.nobody}</Pill>}
                    </div>
                  );
                })}
            </Section>
            <div className="flex flex-col gap-(--screen-gap)">
              <Section label={t.posts.beyond.title}>
                <div className="flex flex-col gap-1.5 px-2 pt-1 pb-2">
                  <p className="text-muted-foreground text-xs text-pretty">{t.posts.beyond.note}</p>
                  {beyond ? (
                    <>
                      <p className="text-sm">{fill(t.posts.beyond.average, { pct: beyond.averagePct, count: beyond.count })}</p>
                      {beyond.best ? <p className="text-muted-foreground text-xs">{fill(t.posts.beyond.best, { post: beyond.best.title, pct: beyond.best.nonFollowerPct ?? 0 })}</p> : null}
                    </>
                  ) : (
                    <p className="text-muted-foreground text-sm text-pretty">{t.posts.beyond.none}</p>
                  )}
                </div>
              </Section>
              <Section label={t.posts.byKind}>
                <p className="text-muted-foreground px-2 pt-1 pb-2 text-xs">{t.posts.byKindNote}</p>
                {kinds.map((entry) => (
                  <div key={entry.kind} className="row-item flex items-center gap-3 px-2 py-1.5">
                    <span className="w-28 shrink-0 text-xs">{t.kinds[entry.kind]}</span>
                    <Meter value={entry.reach} max={Math.max(...kinds.map((k) => k.reach), 1)} tone="brand" className="h-1.5 flex-1" />
                    <span className="num text-muted-foreground w-24 shrink-0 text-right text-[0.6875rem]">{entry.reach} · {Math.round(entry.rate * 100)} %</span>
                  </div>
                ))}
              </Section>
              {pace ? (
                <Section label={t.posts.cadence}>
                  <p className={cn("px-2 py-2 text-sm", pace.actual >= pace.promised ? "text-ok" : "text-warn")}>{fill(t.posts.cadenceNote, { actual: pace.actual, promised: pace.promised })}</p>
                </Section>
              ) : null}
            </div>
          </div>
        </Screen>
      </ViewTab>

      <ViewTab value="sponsors">
        <Screen>
          <Section label={t.sponsorsTab.title}>
            <p className="text-muted-foreground px-2 pt-1 pb-2 text-xs">{t.sponsorsTab.note}</p>
            {delivery.length === 0 ? (
              <p className="text-muted-foreground px-2 pb-3 text-sm">{t.sponsorsTab.none}</p>
            ) : (
              delivery.map(({ sponsor, promised, delivered, owed }) => (
                <div key={sponsor.id} className="row-item border-hairline flex items-center gap-3 border-b px-2 py-2.5 last:border-b-0">
                  <span className="min-w-0 flex-1">
                    <span className="row-title block truncate">{sponsor.name}</span>
                    <span className="row-meta block truncate">{sponsor.obligations.filter((obligation) => !obligation.done).map((obligation) => obligation.label).join(" · ") || t.sponsorsTab.square}</span>
                  </span>
                  <Meter value={delivered} max={Math.max(promised, 1)} tone={owed ? "warn" : delivered === promised ? "ok" : "brand"} className="h-1.5 w-28 shrink-0" />
                  <span className="num text-muted-foreground w-24 shrink-0 text-right text-[0.6875rem]">{fill(t.sponsorsTab.delivered, { delivered, promised })}</span>
                  {owed ? <Pill tone="warn">{t.sponsorsTab.owed}</Pill> : delivered === promised ? <Pill tone="ok">{t.sponsorsTab.square}</Pill> : null}
                </div>
              ))
            )}
          </Section>
        </Screen>
      </ViewTab>
    </ViewTabs>
  );
}

/** Followers week by week, hand-drawn: a line, the target as a dashed rule, and a dot per week. */
function FollowerChart({ weeks, target }: { weeks: ChannelWeek[]; target: number }) {
  const width = 600;
  const height = 160;
  const pad = { left: 36, right: 12, top: 12, bottom: 22 };
  const sorted = [...weeks].sort((a, b) => a.week - b.week);
  const maxY = Math.max(target, ...sorted.map((week) => week.followers)) * 1.08;
  const minWeek = sorted[0]?.week ?? 1;
  const maxWeek = Math.max(sorted[sorted.length - 1]?.week ?? 1, minWeek + 1);
  const x = (week: number) => pad.left + ((week - minWeek) / (maxWeek - minWeek)) * (width - pad.left - pad.right);
  const y = (value: number) => height - pad.bottom - (value / maxY) * (height - pad.top - pad.bottom);
  const path = sorted.map((week, index) => `${index === 0 ? "M" : "L"}${x(week.week).toFixed(1)},${y(week.followers).toFixed(1)}`).join(" ");
  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="block h-auto w-full" role="img" aria-label={t.channel.weekly}>
      {[0.25, 0.5, 0.75, 1].map((fraction) => (
        <line key={fraction} x1={pad.left} x2={width - pad.right} y1={y(maxY * fraction)} y2={y(maxY * fraction)} stroke="var(--hairline)" strokeWidth={1} />
      ))}
      <line x1={pad.left} x2={width - pad.right} y1={y(target)} y2={y(target)} stroke="var(--ok)" strokeWidth={1} strokeDasharray="4 4" />
      <text x={width - pad.right} y={y(target) - 4} textAnchor="end" className="fill-(--ok) font-mono text-[10px]">{target}</text>
      <path d={path} fill="none" stroke="var(--brand)" strokeWidth={2} strokeLinejoin="round" />
      {sorted.map((week) => (
        <g key={week.week}>
          <circle cx={x(week.week)} cy={y(week.followers)} r={3.5} fill="var(--brand)" />
          <text x={x(week.week)} y={height - 6} textAnchor="middle" className="fill-(--muted-foreground) font-mono text-[10px]">W{week.week}</text>
        </g>
      ))}
      {[0.5, 1].map((fraction) => (
        <text key={fraction} x={pad.left - 6} y={y(maxY * fraction) + 3} textAnchor="end" className="fill-(--muted-foreground) font-mono text-[10px]">{Math.round(maxY * fraction)}</text>
      ))}
    </svg>
  );
}

/** This week's figures, typed in from the channel's own Insights screen, or a CSV export of them. */
function WeekForm({ nextWeek, onSave, onImport }: { nextWeek: number; onSave: (week: ChannelWeek) => void; onImport: (weeks: ChannelWeek[]) => void }) {
  const [draft, setDraft] = useState({ week: nextWeek, followers: "", reach: "", posts: "", interactions: "" });
  const numbers = { followers: Number(draft.followers), reach: Number(draft.reach), posts: Number(draft.posts), interactions: Number(draft.interactions) };
  const valid = draft.followers !== "" && draft.reach !== "" && draft.posts !== "" && Object.values(numbers).every((value) => Number.isFinite(value) && value >= 0);
  const field = (key: keyof typeof draft, label: string) => (
    <label className="flex items-center gap-2 text-[0.6875rem]">
      <span className="col-head w-24 shrink-0">{label}</span>
      <input type="number" inputMode="numeric" min={0} value={draft[key]} onChange={(event) => setDraft((current) => ({ ...current, [key]: event.target.value }))} className="num border-border/60 focus-visible:border-brand h-8 w-28 rounded-lg border bg-transparent px-2 text-right text-sm outline-none" />
    </label>
  );
  return (
    <Section label={t.channel.addWeek}>
      <form
        className="flex flex-col gap-2 px-2 py-2"
        onSubmit={(event) => {
          event.preventDefault();
          if (!valid) return;
          onSave({ week: Number(draft.week), ...numbers });
          setDraft({ week: Number(draft.week) + 1, followers: "", reach: "", posts: "", interactions: "" });
        }}
      >
        <p className="text-muted-foreground text-xs leading-relaxed">{t.channel.fromInsights}</p>
        {field("week", t.channel.week)}
        {field("followers", t.channel.followers)}
        {field("reach", t.channel.reach)}
        {field("posts", t.channel.posts)}
        {field("interactions", t.channel.interactions)}
        <div className="flex items-center gap-2">
          <Button type="submit" size="xs" disabled={!valid}>
            {t.channel.save}
          </Button>
          <label className="border-border/60 hover:border-border hover:bg-accent/50 inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 text-xs transition-colors">
            <Upload className="size-3.5" aria-hidden="true" />
            {t.channel.import}
            <input
              type="file"
              accept=".csv,text/csv"
              className="sr-only"
              onChange={async (event) => {
                const file = event.target.files?.[0];
                if (!file) return;
                const weeks = parseInsightsCsv(await file.text());
                if (weeks.length === 0) toast.error(t.channel.importFailed);
                else onImport(weeks);
                event.target.value = "";
              }}
            />
          </label>
        </div>
      </form>
    </Section>
  );
}

/**
 * A CSV with columns for week, followers, reach, posts and interactions, in any order and with the
 * channel's own spellings tolerated: "Followers", "Accounts reached", "Interactions".
 */
export function parseInsightsCsv(text: string): ChannelWeek[] {
  const lines = text.split(/\r?\n/).filter((line) => line.trim() !== "");
  if (lines.length < 2) return [];
  const heads = lines[0]!.split(",").map((head) => head.trim().toLowerCase());
  const find = (...names: string[]) => heads.findIndex((head) => names.some((name) => head.includes(name)));
  const col = { week: find("week"), followers: find("follower"), reach: find("reach"), posts: find("post"), interactions: find("interaction", "engagement") };
  if (col.week < 0 || col.followers < 0 || col.reach < 0 || col.posts < 0) return [];
  const rows: ChannelWeek[] = [];
  for (const line of lines.slice(1)) {
    const cells = line.split(",").map((cell) => cell.trim());
    const pick = (index: number) => (index >= 0 ? Number(cells[index]) : 0);
    const row = { week: pick(col.week), followers: pick(col.followers), reach: pick(col.reach), posts: pick(col.posts), interactions: pick(col.interactions) };
    if ([row.week, row.followers, row.reach, row.posts, row.interactions].every((value) => Number.isFinite(value)) && row.week > 0) rows.push(row);
  }
  return rows;
}

function PostForm({ channelId, onAdd }: { channelId: string; onAdd: (post: Omit<Post, "id">) => void }) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [kind, setKind] = useState<PostKind>("build");
  const [days, setDays] = useState("3");
  if (!open) {
    return (
      <Button size="xs" variant="outline" onClick={() => setOpen(true)}>
        <Plus />
        {t.posts.add}
      </Button>
    );
  }
  return (
    <form
      className="flex flex-wrap items-center gap-1.5"
      onSubmit={(event) => {
        event.preventDefault();
        if (title.trim().length < 2) return;
        onAdd({ channelId, title: title.trim(), kind, status: "idea", dayOffset: Number(days) || 0, ownerId: null, sponsorId: null });
        setTitle("");
        setOpen(false);
      }}
    >
      <input autoFocus value={title} onChange={(event) => setTitle(event.target.value)} placeholder={t.posts.titlePlaceholder} className="border-border/60 focus-visible:border-brand h-7 w-44 rounded-lg border bg-transparent px-2 text-xs outline-none" />
      <select value={kind} onChange={(event) => setKind(event.target.value as PostKind)} aria-label={t.posts.kind} className="border-border/60 bg-panel h-7 rounded-lg border px-1.5 text-xs outline-none">
        {KINDS.map((entry) => (
          <option key={entry} value={entry}>
            {t.kinds[entry]}
          </option>
        ))}
      </select>
      <input type="number" value={days} onChange={(event) => setDays(event.target.value)} aria-label={t.posts.when} className="num border-border/60 h-7 w-14 rounded-lg border bg-transparent px-1.5 text-right text-xs outline-none" />
      <Button type="submit" size="xs">{t.posts.add}</Button>
    </form>
  );
}

/** A posted post's figures, typed in from the channel's insights, the non-follower share with them. */
function PostFigures({ post }: { post: Post }) {
  const setPostFigures = useSeason((state) => state.setPostFigures);
  const d = t.posts.figuresDialog;
  return (
    <QuickDialog
      trigger={
        <Button size="icon" variant="ghost" className="size-7 shrink-0" aria-label={fill(d.title, { post: post.title })} title={t.posts.figuresButton}>
          <ChartColumn className="size-3.5" />
        </Button>
      }
      title={fill(d.title, { post: post.title })}
      description={d.description}
      fields={[
        { key: "reach", label: d.reach, type: "number", initial: post.reach !== undefined ? String(post.reach) : "" },
        { key: "interactions", label: d.interactions, type: "number", initial: post.interactions !== undefined ? String(post.interactions) : "" },
        { key: "nonFollowers", label: d.nonFollowers, type: "number", initial: post.nonFollowerPct !== undefined ? String(post.nonFollowerPct) : "" },
      ]}
      submit={d.submit}
      onSubmit={(values) => {
        const read = (value: string | undefined) => (value?.trim() ? Number(value) : undefined);
        const reach = read(values.reach);
        const interactions = read(values.interactions);
        const pct = read(values.nonFollowers);
        const bad = (value: number | undefined, max = Number.POSITIVE_INFINITY) => value !== undefined && (!Number.isFinite(value) || value < 0 || value > max);
        if (bad(reach) || bad(interactions) || bad(pct, 100)) return d.invalid;
        setPostFigures(post.id, { reach, interactions, nonFollowerPct: pct === undefined ? undefined : Math.round(pct) });
      }}
      success={fill(d.saved, { post: post.title })}
    />
  );
}
