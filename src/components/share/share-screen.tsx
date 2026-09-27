"use client";

import { Check, Copy, Download, ExternalLink, Globe, GraduationCap, Printer, ShieldCheck } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/workspace/page-header";
import { Screen, Section } from "@/components/workspace/row";
import { Pill } from "@/components/workspace/status";
import { AreaRow } from "@/components/workspace/view-tabs";
import type { ShareKind, ShareLink } from "@/lib/share/links";
import { fill, messages } from "@/lib/messages";
import { secs } from "@/lib/race/format";
import { backers, raceCard, raceCardText, sponsorReport, weeklyUpdate, type RaceCardData, type Written } from "@/lib/share/content";
import { isObserver } from "@/lib/season/roles";
import { useSeason } from "@/lib/season/store";
import { cn } from "@/lib/utils";
import { usePreviewMode } from "@/lib/workspace-navigation";

const t = messages.share;
const l = t.links;
const DAY = 86_400_000;

/** The sample team's links: both live, opening the sample's own pages. */
function sampleLinks(): ShareLink[] {
  const now = new Date().toISOString();
  const base = { createdBy: "u-alex", createdAt: now, approvedBy: "u-teacher", approvedAt: now, revokedAt: null };
  return [
    { ...base, id: "00000000-0000-4000-8000-00000000000a", kind: "profile", token: "sample", expiresAt: null },
    { ...base, id: "00000000-0000-4000-8000-00000000000b", kind: "review", token: "sample-review", expiresAt: new Date(Date.now() + 12 * DAY).toISOString() },
  ];
}

const live = (link: ShareLink) => !link.revokedAt && (!link.expiresAt || new Date(link.expiresAt).getTime() > Date.now());
const urlOf = (link: ShareLink) => `${window.location.origin}/s/${link.token}`;
const endDate = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short" });

/** The team's links, from the server, or the sample's when this is the sample. */
function useShareLinks(teamId: string, preview: boolean) {
  const [links, setLinks] = useState<ShareLink[] | null>(null);
  const refresh = useCallback(async () => {
    if (preview) return setLinks((current) => current ?? sampleLinks());
    try {
      const response = await fetch(`/api/shares?team=${encodeURIComponent(teamId)}`, { cache: "no-store" });
      if (!response.ok) throw new Error(String(response.status));
      setLinks(((await response.json()) as { links: ShareLink[] }).links);
    } catch {
      setLinks([]);
    }
  }, [teamId, preview]);
  useEffect(() => {
    void refresh();
  }, [refresh]);

  const call = async (method: "POST" | "PATCH", body: Record<string, unknown>) => {
    const response = await fetch("/api/shares", { method, headers: { "content-type": "application/json" }, body: JSON.stringify({ team: teamId, ...body }) });
    if (!response.ok) throw new Error(String(response.status));
  };
  const make = async (kind: ShareKind) => {
    if (preview) return toast(l.sample);
    try {
      await call("POST", { kind });
      await refresh();
    } catch {
      toast.error(l.failed);
    }
  };
  const change = async (link: ShareLink, action: "approve" | "stop") => {
    if (preview) {
      if (action === "stop") setLinks((current) => current?.map((entry) => (entry.id === link.id ? { ...entry, revokedAt: new Date().toISOString() } : entry)) ?? null);
      return toast(action === "stop" ? l.stopped : l.approved);
    }
    try {
      await call("PATCH", { id: link.id, action });
      toast(action === "stop" ? l.stopped : l.approved);
      await refresh();
    } catch {
      toast.error(l.failed);
    }
  };
  return { links, make, change };
}

/** Prints one block of the page, nothing else, which is also how a browser saves it as a PDF. */
function printOnly(element: HTMLElement | null) {
  if (!element) return;
  element.dataset.printing = "true";
  document.body.classList.add("printing-one");
  const done = () => {
    delete element.dataset.printing;
    document.body.classList.remove("printing-one");
  };
  window.addEventListener("afterprint", done, { once: true });
  window.print();
}

async function copyText(text: string, message: string) {
  try {
    await navigator.clipboard.writeText(text);
    toast(message);
  } catch {
    toast.error(l.failed);
  }
}

/**
 * What the team shows outside itself. Links to pages anyone with them may open (its page for the
 * world, and a private one for a judge or a teacher), which work only once an adult on the team
 * has approved them; and things to send, written from the season: the weekly update, a report for
 * a sponsor and the race card. Nothing here names a person or shows a photo, money or the chat.
 */
export function ShareScreen() {
  const season = useSeason((state) => state.season);
  const preview = usePreviewMode();
  const me = season.members.find((member) => member.id === season.me);
  const adult = isObserver(me?.role);
  const canMake = adult || me?.role === "manager";
  const hasAdult = preview || season.members.some((member) => isObserver(member.role));
  const { links, make, change } = useShareLinks(season.team.id, preview);

  return (
    <div className="flex flex-col">
      <PageHeader title={t.title} subtitle={t.blurb} tabs={<AreaRow area="enterprise" />} />
      <Screen>
        <p className="text-muted-foreground flex max-w-3xl items-start gap-2 text-sm leading-relaxed">
          <ShieldCheck className="text-ok mt-0.5 size-4 shrink-0" aria-hidden="true" />
          {t.safety}
        </p>

        <Section label={l.profileTitle}>
          <LinkBlock kind="profile" icon={<Globe className="size-4" aria-hidden="true" />} body={l.profileBody} links={links} canMake={canMake && hasAdult} adult={adult} hasAdult={hasAdult} preview={preview} onMake={make} onChange={change} />
        </Section>
        <Section label={l.reviewTitle}>
          <LinkBlock kind="review" icon={<GraduationCap className="size-4" aria-hidden="true" />} body={l.reviewBody} links={links} canMake={canMake && hasAdult} adult={adult} hasAdult={hasAdult} preview={preview} onMake={make} onChange={change} />
        </Section>

        <Section label={t.weekly.heading}>
          <Writing body={t.weekly.body} written={weeklyUpdate(season)} />
        </Section>
        <SponsorBlock />
        <Section label={t.race.heading}>
          <RaceBlock card={raceCard(season)} />
        </Section>
      </Screen>
    </div>
  );
}

function LinkBlock({ kind, icon, body, links, canMake, adult, hasAdult, preview, onMake, onChange }: { kind: ShareKind; icon: ReactNode; body: string; links: ShareLink[] | null; canMake: boolean; adult: boolean; hasAdult: boolean; preview: boolean; onMake: (kind: ShareKind) => void; onChange: (link: ShareLink, action: "approve" | "stop") => void }) {
  const mine = (links ?? []).filter((link) => link.kind === kind && live(link));
  // A public page is one link; reviews can be one per judge or teacher.
  const canAdd = canMake && (kind === "review" || mine.length === 0);
  return (
    <div className="bg-panel border-border/50 flex flex-col gap-3 rounded-2xl border p-4">
      <p className="text-muted-foreground flex items-start gap-2 text-sm leading-relaxed">
        <span className="text-foreground mt-0.5">{icon}</span>
        {body}
      </p>
      {links !== null && mine.length === 0 ? <p className="text-muted-foreground text-xs font-medium">{l.none}</p> : null}
      <ul className="flex flex-col gap-2">
        {mine.map((link) => (
          <li key={link.id} className="bg-background flex flex-col gap-2 rounded-xl border px-3 py-2.5">
            <div className="flex flex-wrap items-center gap-2">
              {link.approvedAt ? <Pill tone="ok">{l.live}</Pill> : <span className="text-warn text-xs font-medium">{l.waiting}</span>}
              {link.expiresAt ? <span className="text-muted-foreground text-xs">{fill(l.ends, { date: endDate(link.expiresAt) })}</span> : null}
              {link.approvedAt ? <span className="num text-muted-foreground min-w-0 flex-1 truncate text-xs">{`/s/${link.token.slice(0, 10)}…`}</span> : null}
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {link.approvedAt ? (
                <>
                  <Button size="sm" variant="outline" onClick={() => void copyText(urlOf(link), l.copied)}>
                    <Copy />
                    {l.copy}
                  </Button>
                  <Button size="sm" variant="ghost" asChild>
                    <a href={`/s/${link.token}`} target="_blank" rel="noreferrer">
                      <ExternalLink />
                      {l.open}
                    </a>
                  </Button>
                </>
              ) : adult ? (
                <Button size="sm" onClick={() => onChange(link, "approve")}>
                  <Check />
                  {l.approve}
                </Button>
              ) : null}
              {canMake || adult ? (
                <Button size="sm" variant="ghost" className="text-muted-foreground ml-auto" onClick={() => onChange(link, "stop")}>
                  {l.stop}
                </Button>
              ) : null}
            </div>
          </li>
        ))}
      </ul>
      {canAdd ? (
        <div>
          <Button size="sm" variant={mine.length > 0 ? "outline" : "default"} onClick={() => onMake(kind)}>
            {mine.length > 0 ? l.makeAgain : l.make}
          </Button>
        </div>
      ) : !hasAdult ? (
        <p className="text-muted-foreground text-xs">{l.noAdult}</p>
      ) : !canMake && mine.length === 0 ? (
        <p className="text-muted-foreground text-xs">{l.notYours}</p>
      ) : null}
      {preview ? <p className="text-muted-foreground text-xs">{l.sample}</p> : null}
    </div>
  );
}

/** A piece of writing to send: the words as they will read, and ways to take them away. */
function Writing({ body, written }: { body: string; written: Written }) {
  const sheet = useRef<HTMLElement>(null);
  return (
    <div className="flex flex-col gap-3">
      <p className="text-muted-foreground max-w-3xl text-sm leading-relaxed">{body}</p>
      <article ref={sheet} className="bg-background flex max-w-2xl flex-col gap-4 rounded-2xl border p-5 md:p-6">
        <header className="flex flex-col gap-1">
          <h3 className="text-lg font-semibold">{written.title}</h3>
          <p className="text-muted-foreground text-sm">{written.subtitle}</p>
        </header>
        {written.sections
          .filter((section) => section.lines.length > 0)
          .map((section) => (
            <section key={section.heading} className="flex flex-col gap-1.5">
              <h4 className="col-head">{section.heading}</h4>
              <ul className="flex flex-col gap-1 text-sm leading-relaxed">
                {section.lines.map((line) => (
                  <li key={line} className="flex gap-2">
                    <span className="text-muted-foreground" aria-hidden="true">
                      ·
                    </span>
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        <p className="text-muted-foreground border-t pt-3 text-xs">{t.powered}</p>
      </article>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="outline" onClick={() => void copyText(written.text, t.weekly.copied)}>
          <Copy />
          {t.weekly.copy}
        </Button>
        <Button size="sm" variant="ghost" onClick={() => printOnly(sheet.current)}>
          <Printer />
          {t.weekly.print}
        </Button>
      </div>
    </div>
  );
}

function SponsorBlock() {
  const season = useSeason((state) => state.season);
  const sponsors = backers(season);
  const [picked, setPicked] = useState<string>(sponsors[0]?.id ?? "");
  const report = picked ? sponsorReport(season, picked) : null;
  return (
    <Section label={t.sponsor.heading}>
      {sponsors.length === 0 ? (
        <p className="text-muted-foreground text-sm">{t.sponsor.none}</p>
      ) : (
        <div className="flex flex-col gap-3">
          <label className="flex max-w-xs flex-col gap-1.5">
            <span className="text-xs font-medium">{t.sponsor.pick}</span>
            <select value={picked} onChange={(event) => setPicked(event.target.value)} className="focus-visible:border-foreground/40 bg-background h-9 rounded-md border px-2.5 text-sm outline-none">
              {sponsors.map((sponsor) => (
                <option key={sponsor.id} value={sponsor.id}>
                  {sponsor.name}
                </option>
              ))}
            </select>
          </label>
          {report ? <Writing body={t.sponsor.body} written={report} /> : null}
        </div>
      )}
    </Section>
  );
}

/** Draws the race card at the size social apps show a portrait post, in the page's own type. */
async function drawRaceCard(card: RaceCardData): Promise<Blob | null> {
  await document.fonts?.ready;
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1350;
  const context = canvas.getContext("2d");
  if (!context) return null;
  const style = getComputedStyle(document.body);
  const sans = style.fontFamily;
  const ink = "#111110";
  const muted = "#52524c";
  const cobalt = "#1c37ee";
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = cobalt;
  context.fillRect(0, 0, canvas.width, 14);
  const left = 96;
  context.textBaseline = "alphabetic";
  context.fillStyle = ink;
  context.font = `600 68px ${sans}`;
  context.fillText(card.team, left, 210, canvas.width - left * 2);
  context.fillStyle = muted;
  context.font = `400 38px ${sans}`;
  context.fillText(`${card.event} · ${card.className}`, left, 272, canvas.width - left * 2);
  context.font = `500 34px ${sans}`;
  context.fillText(t.race.best, left, 560);
  if (card.best) {
    context.fillStyle = cobalt;
    context.font = `600 230px ${sans}`;
    context.fillText(card.best, left - 8, 780);
    const width = context.measureText(card.best).width;
    context.fillStyle = muted;
    context.font = `500 72px ${sans}`;
    context.fillText("s", left + width + 12, 780);
    context.fillStyle = ink;
    context.font = `400 42px ${sans}`;
    context.fillText(card.runs === 1 ? t.race.runsOne : fill(t.race.runs, { count: card.runs }), left, 880);
    if (card.gap !== null) {
      context.fillStyle = muted;
      context.fillText(`${fill(t.race.target, { time: card.target })} · ${card.gap > 0 ? fill(t.race.toFind, { gap: secs(card.gap) }) : fill(t.race.under, { gap: secs(-card.gap) })}`, left, 944, canvas.width - left * 2);
    }
  }
  context.fillStyle = muted;
  context.font = `400 28px ${sans}`;
  context.fillText(t.powered, left, 1260);
  return new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
}

function RaceBlock({ card }: { card: RaceCardData }) {
  const save = async () => {
    const blob = await drawRaceCard(card);
    if (!blob) return toast.error(l.failed);
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${card.team.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-race-card.png`;
    anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 2_000);
    toast(t.race.saved);
  };
  return (
    <div className="flex flex-col gap-3">
      <p className="text-muted-foreground max-w-3xl text-sm leading-relaxed">{t.race.body}</p>
      <figure aria-label={fill(t.race.label, { team: card.team })} className="bg-background relative flex aspect-[4/5] w-full max-w-xs flex-col overflow-hidden rounded-2xl border p-6 shadow-sm">
        <span className="bg-cobalt absolute inset-x-0 top-0 h-1" aria-hidden="true" />
        <span className="text-lg leading-tight font-semibold">{card.team}</span>
        <span className="text-muted-foreground text-xs">
          {card.event} · {card.className}
        </span>
        {card.best ? (
          <div className="mt-auto flex flex-col gap-1">
            <span className="text-muted-foreground text-xs">{t.race.best}</span>
            <span className="text-cobalt num text-5xl leading-none font-semibold">
              {card.best}
              <span className="text-muted-foreground ml-1 text-xl font-medium">s</span>
            </span>
            <span className="text-sm">{card.runs === 1 ? t.race.runsOne : fill(t.race.runs, { count: card.runs })}</span>
            {card.gap !== null ? (
              <span className={cn("text-xs", card.gap > 0 ? "text-muted-foreground" : "text-ok")}>
                {fill(t.race.target, { time: card.target })} · {card.gap > 0 ? fill(t.race.toFind, { gap: secs(card.gap) }) : fill(t.race.under, { gap: secs(-card.gap) })}
              </span>
            ) : null}
          </div>
        ) : (
          <p className="text-muted-foreground mt-auto text-sm">{t.race.noRuns}</p>
        )}
        <span className="text-muted-foreground mt-6 text-[0.6875rem]">{t.powered}</span>
      </figure>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="outline" disabled={!card.best} onClick={() => void save()}>
          <Download />
          {t.race.save}
        </Button>
        <Button size="sm" variant="ghost" disabled={!card.best} onClick={() => void copyText(raceCardText(card), t.weekly.copied)}>
          <Copy />
          {t.race.copy}
        </Button>
      </div>
    </div>
  );
}
