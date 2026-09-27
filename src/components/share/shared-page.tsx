import Link from "next/link";
import { Drawing } from "@/components/car/drawing";
import { fill, messages } from "@/lib/messages";
import { pageLimit } from "@/lib/portfolio/limits";
import { secs } from "@/lib/race/format";
import { backers, bestRun, eventLine, gainedSinceFirst } from "@/lib/share/content";
import { checklistCoverage } from "@/lib/season/derive";
import type { Season } from "@/lib/season/types";
import { teamRuleset } from "@/lib/spec/team";

const t = messages.share.page;
const sections = messages.screens.portfolio.evidence.sections as Record<string, string>;

/** The country's name in the reader's language, from its two letters. */
function countryName(code: string): string {
  try {
    return new Intl.DisplayNames(["en-GB"], { type: "region" }).of(code) ?? code;
  } catch {
    return code;
  }
}

function Heading({ children }: { children: React.ReactNode }) {
  return <h2 className="col-head mb-3">{children}</h2>;
}

function Figure({ label, value, unit, accent = false }: { label: string; value: string; unit?: string; accent?: boolean }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-muted-foreground text-xs">{label}</span>
      <span className={accent ? "text-cobalt num text-2xl font-semibold" : "num text-2xl font-semibold"}>
        {value}
        {unit ? <span className="text-muted-foreground ml-1 text-sm font-normal">{unit}</span> : null}
      </span>
    </div>
  );
}

/**
 * A team's page for the world (a profile) or for a judge or a teacher (a review), built from the
 * records the link allows and nothing else. It names no one: the work speaks for the team.
 */
export function SharedPage({ season, kind, country, expiresAt, sample = false }: { season: Season; kind: "profile" | "review"; country?: string; expiresAt?: string | null; sample?: boolean }) {
  const { team } = season;
  const current = season.versions.find((version) => version.id === season.build.versionId) ?? season.versions[0];
  const best = bestRun(season);
  const gained = gainedSinceFirst(season);
  const thanks = backers(season);
  const milestones = [...season.milestones].sort((a, b) => a.start - b.start);
  const identity = season.identity;
  const classKey = team.className.toLowerCase() as keyof typeof t.classes;
  const facts = [t.classes[classKey] ?? team.className, country ? countryName(country) : null].filter(Boolean).join(" · ");

  return (
    <div className="bg-background text-foreground min-h-svh">
      <main className="mx-auto flex max-w-3xl flex-col gap-10 px-4 py-10 md:px-6 md:py-14">
        <header className="flex flex-col gap-3">
          {identity?.colours?.length ? (
            <div className="flex gap-1.5" aria-hidden="true">
              {identity.colours.slice(0, 4).map((colour) => (
                <span key={colour.id} className="size-3 rounded-full border" style={{ background: colour.hex }} />
              ))}
            </div>
          ) : null}
          <h1 className="font-display text-4xl leading-tight md:text-5xl">{team.name}</h1>
          <p className="text-muted-foreground text-sm">{facts}</p>
          {identity?.tagline ? <p className="text-lg text-pretty">{identity.tagline}</p> : null}
          <p className="text-sm">
            <span className="font-medium">{fill(t.season, { week: team.week, total: team.totalWeeks })}</span>
            <span className="text-muted-foreground"> · {eventLine(season)}</span>
          </p>
        </header>

        <section aria-label={t.car} className="grid grid-cols-2 gap-6 rounded-2xl border p-5 md:grid-cols-4">
          <Figure label={t.best} value={best ? secs(best.run.timeS) : "–"} unit={best ? "s" : undefined} accent />
          <Figure label={t.target} value={secs(season.race.targetS)} unit="s" />
          <Figure label={t.mass} value={current ? current.massG.toFixed(1) : "–"} unit={current ? "g" : undefined} />
          <Figure label={t.versions} value={String(season.versions.length)} />
        </section>

        {current ? (
          <section>
            <Heading>{t.car}</Heading>
            <div className="overflow-hidden rounded-2xl border">
              <Drawing version={current} />
            </div>
            <p className="text-muted-foreground mt-2 text-sm">
              {fill(t.carNow, { version: current.name })}
              {gained !== null && gained > 0 ? ` · ${fill(messages.share.weekly.gained, { time: secs(gained) })}` : ""}
            </p>
          </section>
        ) : null}

        {season.versions.length > 1 ? (
          <section>
            <Heading>{t.history}</Heading>
            <ol className="flex flex-col divide-y rounded-2xl border">
              {season.versions.map((version) => (
                <li key={version.id} className="flex flex-col gap-1 px-4 py-3">
                  <div className="flex items-baseline gap-3">
                    <span className="font-medium">{version.name}</span>
                    <span className="text-muted-foreground text-xs">{version.date}</span>
                    {version.bestS > 0 ? <span className="num ml-auto text-sm">{secs(version.bestS)} s</span> : null}
                  </div>
                  {version.changelog ? <p className="text-muted-foreground text-sm">{version.changelog}</p> : null}
                  {kind === "review" && version.why ? <p className="text-sm">{version.why}</p> : null}
                </li>
              ))}
            </ol>
          </section>
        ) : null}

        {milestones.length > 0 ? (
          <section>
            <Heading>{t.plan}</Heading>
            <ol className="flex flex-col gap-1.5">
              {milestones.map((milestone) => {
                const done = milestone.end < team.week;
                const now = milestone.start <= team.week && team.week <= milestone.end;
                const left = ((milestone.start - 1) / team.totalWeeks) * 100;
                const width = (Math.max(1, milestone.end - milestone.start + 1) / team.totalWeeks) * 100;
                return (
                  <li key={milestone.id} className="grid grid-cols-[minmax(0,11rem)_1fr] items-center gap-3 text-sm">
                    <span className={done ? "text-muted-foreground truncate" : "truncate"}>{milestone.title}</span>
                    <span className="bg-accent/50 relative h-2 rounded-full" aria-hidden="true">
                      <span className={now ? "bg-cobalt absolute inset-y-0 rounded-full" : done ? "bg-foreground/40 absolute inset-y-0 rounded-full" : "bg-foreground/15 absolute inset-y-0 rounded-full"} style={{ left: `${left}%`, width: `${Math.min(width, 100 - left)}%` }} />
                    </span>
                  </li>
                );
              })}
            </ol>
          </section>
        ) : null}

        {thanks.length > 0 ? (
          <section>
            <Heading>{t.sponsors}</Heading>
            <ul className="flex flex-wrap gap-2">
              {thanks.map((sponsor) => (
                <li key={sponsor.id} className="rounded-full border px-3 py-1.5 text-sm">
                  {sponsor.name}
                  {sponsor.inKind ? <span className="text-muted-foreground"> · {fill(t.inKind, { what: sponsor.inKind })}</span> : null}
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {kind === "review" ? <Review season={season} /> : null}

        <footer className="text-muted-foreground flex flex-wrap items-center gap-x-3 gap-y-1 border-t pt-5 text-xs">
          <span>{sample ? t.sampleNote : kind === "review" && expiresAt ? fill(t.review, { date: new Date(expiresAt).toLocaleDateString("en-GB", { day: "numeric", month: "short" }) }) : t.profile}</span>
          <Link href="/" className="hover:text-foreground ml-auto underline-offset-4 hover:underline">
            {messages.share.powered}
          </Link>
        </footer>
      </main>
    </div>
  );
}

/** What a judge or a teacher looks at: the portfolio's state, its evidence, the rules checks and the aero. */
function Review({ season }: { season: Season }) {
  const ruleset = teamRuleset(season);
  const coverage = checklistCoverage(season);
  const versionName = (id: string) => season.versions.find((version) => version.id === id)?.name ?? id;
  const latestChecks = [...new Map([...season.specRecords].reverse().map((record) => [record.versionId, record])).values()];
  return (
    <>
      {season.portfolios.length > 0 ? (
        <section>
          <Heading>{t.portfolio}</Heading>
          <ul className="flex flex-col divide-y rounded-2xl border">
            {season.portfolios.map((portfolio) => {
              const limit = pageLimit(portfolio, ruleset);
              const covered = coverage.find((entry) => entry.key === portfolio.key)?.covered ?? [];
              return (
                <li key={portfolio.key} className="flex flex-col gap-0.5 px-4 py-3">
                  <span className="font-medium">{sections[portfolio.section] ?? portfolio.section}</span>
                  <span className="text-muted-foreground text-sm">
                    {limit ? fill(t.pages, { drafted: portfolio.draftPages, limit: limit.pages }) : fill(t.pagesNoLimit, { drafted: portfolio.draftPages })} · {fill(t.criteria, { covered: covered.filter((entry) => entry.has).length, total: covered.length })}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}
      {season.evidence.length > 0 ? (
        <section>
          <Heading>{t.evidence}</Heading>
          <ul className="flex flex-col gap-1.5 text-sm">
            {season.evidence.map((entry) => (
              <li key={entry.id} className="flex gap-3">
                <span className="min-w-0 flex-1">{entry.title}</span>
                <span className="text-muted-foreground shrink-0 text-xs">{sections[entry.section] ?? entry.section}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      {latestChecks.length > 0 ? (
        <section>
          <Heading>{t.spec}</Heading>
          <ul className="flex flex-col gap-1.5 text-sm">
            {latestChecks.map((record) => (
              <li key={record.id}>{fill(t.specLine, { version: versionName(record.versionId), passed: record.passed, total: record.total, penalty: record.penalty })}</li>
            ))}
          </ul>
        </section>
      ) : null}
      {season.aero.length > 0 ? (
        <section>
          <Heading>{t.aero}</Heading>
          <ul className="flex flex-col gap-1.5 text-sm">
            {season.aero.slice(0, 8).map((figure) => (
              <li key={figure.id} className="flex gap-3">
                <span className="min-w-0 flex-1">{versionName(figure.versionId)}</span>
                <span className="num shrink-0">{fill(t.aeroFigure, { drag: figure.dragN.toFixed(3), speed: figure.speedMs })}</span>
                <span className="text-muted-foreground w-20 shrink-0 text-xs">{t.methods[figure.method]}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </>
  );
}
