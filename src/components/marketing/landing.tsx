"use client";

import { ArrowRight, ArrowUpRight, Check, Circle, Pause, Play } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { BetaForm } from "@/components/marketing/beta-form";
import { EngineeringBand } from "@/components/marketing/engineering";
import { Count, FillText, Lines, useReveal } from "@/components/marketing/motion";
import { RaceBand } from "@/components/marketing/race-band";
import { SiteFooter, SiteHeader } from "@/components/marketing/site-chrome";
import { Stage } from "@/components/marketing/stage";
import { Wordmark } from "@/components/ui/wordmark";
import { fill, messages } from "@/lib/messages";
import type { RaceSample } from "@/lib/race/sample";
import type { RegionOption } from "@/lib/regions";
import { AREAS, AREA_POINTS, PHASES, PLAYS } from "@/lib/season/playbook";

const t = messages.site;
type ViewKey = keyof typeof t.frame.views;
const VIEW_KEYS = Object.keys(t.frame.views) as ViewKey[];
const TOUR_STEP_MS = 6000;
/** Where each of the four moves is done in the product. */
const MOVES = ["plan", "car", "money", "portfolio"] as const;

/**
 * The public site. A dark stage with the sample team's car on it, held while the car turns, then
 * a cobalt panel that slides over it with what the product does and the workspace itself. After
 * that the page is white again: where the sample car's next hundredth is, the real screens, the
 * car drawn to the millimetre, how a season is judged, the four moves, questions, and a dark panel
 * to ask for early access. Things arrive once as they come into view and then hold still; with
 * reduced motion they simply appear.
 */
export function Landing({ regions, race, work }: { regions: RegionOption[]; race: RaceSample; /** Minutes logged on the sample car each day, oldest first. */ work: number[] }) {
  const total = AREAS.reduce((sum, area) => sum + AREA_POINTS[area], 0);
  return (
    <main className="site" id="top">
      <SiteHeader />

      <Stage>
        <Statement />
      </Stage>

      <Section id="race" eyebrow={t.race.eyebrow} title={t.race.title} lead={fill(t.race.lead, { points: AREA_POINTS.racing, total: total.toLocaleString("en-GB") })}>
        <RaceBand race={race} />
      </Section>

      <Section id="product" eyebrow={t.showcase.eyebrow} title={t.showcase.title} lead={t.showcase.lead}>
        <Showcase />
      </Section>

      <Section id="car" eyebrow={t.engineering.eyebrow} title={t.engineering.title} lead={t.engineering.lead}>
        <EngineeringBand />
      </Section>

      <Judged />

      <Section eyebrow={t.product.eyebrow} title={t.product.title} lead={t.product.lead}>
        <div className="site-grid">
          <Cell wide title={t.product.calendar.title} body={t.product.calendar.body}><CalendarFragment /></Cell>
          <Cell title={t.product.versions.title} body={t.product.versions.body}><VersionsFragment /></Cell>
          <Cell title={t.product.rules.title} body={t.product.rules.body}><RulesFragment /></Cell>
          <Cell wide title={t.product.money.title} body={t.product.money.body}><MoneyFragment /></Cell>
          <Cell wide title={t.product.session.title} body={t.product.session.body}><SessionFragment week={work} /></Cell>
          <Cell title={t.product.tips.title} body={t.product.tips.body}><TipFragment /></Cell>
        </div>
      </Section>

      <Moves />

      <Section id="faq" eyebrow={t.faq.eyebrow} title={t.faq.title}>
        <dl className="site-faq">
          {t.faq.items.map(([q, a]) => (
            <div key={q}>
              <dt>{q}</dt>
              <dd>{a}</dd>
            </div>
          ))}
        </dl>
      </Section>

      <EarlyAccess regions={regions} />

      <SiteFooter />
    </main>
  );
}

/** A white section: eyebrow, a heading that rises line by line, a lead, and what it introduces. */
function Section({ id, eyebrow, title, lead, children }: { id?: string; eyebrow: string; title: string; lead?: string; children: React.ReactNode }) {
  const ref = useReveal<HTMLDivElement>();
  return (
    <section id={id} className="site-section">
      <div className="site-wrap" ref={ref}>
        <span className="site-eyebrow rv">{eyebrow}</span>
        <h2>
          <Lines lines={[title]} />
        </h2>
        {lead ? <p className="rv" style={{ "--i": 1 } as React.CSSProperties}>{lead}</p> : null}
        <div className="rv" style={{ "--i": 2 } as React.CSSProperties}>
          {children}
        </div>
      </div>
    </section>
  );
}

/**
 * The cobalt panel that slides over the stage: what the product does, read word by word as it
 * scrolls, three figures from the playbook itself that count up once as they arrive, and the
 * workspace in a frame.
 */
function Statement() {
  const s = t.statement;
  const points = AREAS.reduce((sum, area) => sum + AREA_POINTS[area], 0);
  const stats: [number, string][] = [
    [PLAYS.length, s.stats.plays],
    [PHASES.length, s.stats.phases],
    [points, s.stats.points],
  ];
  const ref = useReveal<HTMLDListElement>();
  return (
    <section className="statement" aria-labelledby="statement-title">
      <div className="statement-inner">
        <h2 id="statement-title" className="statement-eyebrow">{s.eyebrow}</h2>
        <FillText className="statement-text" text={s.text} />
        <dl className="statement-stats" ref={ref}>
          {stats.map(([value, label], i) => (
            <div key={label} className="rv" style={{ "--i": i } as React.CSSProperties}>
              <dt>{label}</dt>
              <dd>
                <Count value={value} />
              </dd>
            </div>
          ))}
        </dl>
        <Link href="/guide" className="statement-guide">
          {s.guide}
          <ArrowRight size={15} strokeWidth={1.75} aria-hidden="true" />
        </Link>
        <div className="statement-frame" aria-label={t.frame.workspace} role="region">
          <Frame />
        </div>
      </div>
    </section>
  );
}

/**
 * How a season is judged, as an editorial list: each area, what its points are made of, and a
 * bar for its share against the biggest. Largest first, so the eye meets the weight of the
 * scorecard in order.
 */
function Judged() {
  const j = t.judged;
  const ref = useReveal<HTMLDivElement>();
  const order = [...AREAS].sort((a, b) => AREA_POINTS[b] - AREA_POINTS[a]);
  const most = AREA_POINTS[order[0]!];
  return (
    <section id="judged" className="site-section">
      <div className="site-wrap" ref={ref}>
        <span className="site-eyebrow rv">{j.eyebrow}</span>
        <h2>
          <Lines lines={j.lines} />
        </h2>
        <p className="rv" style={{ "--i": 1 } as React.CSSProperties}>{j.lead}</p>
        <ol className="judged-list">
          {order.map((area, i) => (
            <li key={area} className="rv" style={{ "--i": i + 2, "--share": AREA_POINTS[area] / most } as React.CSSProperties}>
              <span className="judged-n">{String(i + 1).padStart(2, "0")}</span>
              <strong>{messages.playbook.areas[area]}</strong>
              <span className="judged-split">{messages.guide.points.split[area]}</span>
              <span className="judged-pts">{fill(messages.guide.points.pts, { points: AREA_POINTS[area] })}</span>
              <span className="judged-bar" aria-hidden="true" />
            </li>
          ))}
        </ol>
        <div className="judged-foot rv" style={{ "--i": 8 } as React.CSSProperties}>
          <Link href="/guide#judging" className="judged-link">
            {j.link}
            <ArrowUpRight size={15} strokeWidth={1.75} aria-hidden="true" />
          </Link>
          <p>{messages.guide.points.note}</p>
        </div>
      </div>
    </section>
  );
}

/**
 * The season in four moves, read left to right like a strip of the season: a rule over each, the
 * move, a line on it, and the screen where it is made. Hovering one turns its rule cobalt.
 */
function Moves() {
  const ref = useReveal<HTMLDivElement>();
  return (
    <section className="site-section">
      <div className="site-wrap" ref={ref}>
        <span className="site-eyebrow rv">{t.steps.eyebrow}</span>
        <h2>
          <Lines lines={[t.steps.title]} />
        </h2>
        <ol className="moves">
          {t.steps.items.map(([name, body], i) => {
            const key = MOVES[i]!;
            const section = t.nav.productMenu.items[key].title;
            return (
              <li key={name} className="rv" style={{ "--i": i + 1 } as React.CSSProperties}>
                <Link href={`/preview/${key}`} className="move">
                  <span className="move-n">{i + 1}</span>
                  <strong>{name}</strong>
                  <span className="move-body">{body}</span>
                  <span className="move-go">
                    {fill(t.steps.open, { section })}
                    <ArrowUpRight size={14} strokeWidth={1.75} aria-hidden="true" />
                  </span>
                </Link>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}

/** The last word: a dark panel with the same light as the stage, and the form on a white card. */
function EarlyAccess({ regions }: { regions: RegionOption[] }) {
  const ref = useReveal<HTMLDivElement>();
  return (
    <section id="beta" className="site-beta">
      <div className="site-wrap">
        <div className="beta-stage" ref={ref}>
          <svg className="beta-trails" viewBox="0 0 1200 700" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
            <defs>
              <linearGradient id="beta-trail" x1="0" x2="1" y1="0" y2="0">
                <stop offset="0" stopColor="#2b4cff" stopOpacity="0" />
                <stop offset="0.5" stopColor="#2b4cff" stopOpacity="0.85" />
                <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
              </linearGradient>
              <linearGradient id="beta-trail-signal" x1="0" x2="1" y1="0" y2="0">
                <stop offset="0" stopColor="#ff5a1f" stopOpacity="0" />
                <stop offset="0.6" stopColor="#ff5a1f" stopOpacity="0.8" />
                <stop offset="1" stopColor="#ff5a1f" stopOpacity="0" />
              </linearGradient>
            </defs>
            <path d="M-60 640 C 300 610, 640 520, 1260 470" stroke="url(#beta-trail)" strokeWidth="12" opacity="0.16" pathLength={1} />
            <path d="M-60 640 C 300 610, 640 520, 1260 470" stroke="url(#beta-trail)" strokeWidth="2" pathLength={1} />
            <path d="M-60 590 C 340 566, 700 470, 1260 420" stroke="url(#beta-trail-signal)" strokeWidth="1.3" pathLength={1} />
          </svg>
          <div className="beta-copy">
            <span className="stage-eyebrow rv">{t.beta.eyebrow}</span>
            <h2>
              <Lines lines={t.beta.lines} />
            </h2>
            <p className="rv" style={{ "--i": 2 } as React.CSSProperties}>{t.beta.lead}</p>
          </div>
          <div className="beta-card rv" style={{ "--i": 3 } as React.CSSProperties}>
            <div className="beta-card-core">
              <BetaForm regions={regions} />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/** The workspace in a frame. It walks through three screens on its own until someone touches it. */
function Frame() {
  const [view, setView] = useState<ViewKey>(VIEW_KEYS[0]!);
  const [paused, setPaused] = useState(false);
  const touched = useRef(false);

  useEffect(() => {
    if (paused || touched.current) return;
    if (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => {
      setView((current) => VIEW_KEYS[(VIEW_KEYS.indexOf(current) + 1) % VIEW_KEYS.length]!);
    }, TOUR_STEP_MS);
    return () => window.clearInterval(timer);
  }, [paused, view]);

  const pick = (key: ViewKey) => {
    touched.current = true;
    setView(key);
  };
  const current = t.frame.views[view];

  return (
    <div className="site-frame">
      <div className="frame-bar">
        <Wordmark href="/preview" />
        <span>{t.frame.workspace}</span>
        <button type="button" className="frame-tour" onClick={() => setPaused(!paused)} aria-label={paused ? t.frame.resume : t.frame.pause}>
          {paused ? <Play size={12} /> : <Pause size={12} />}
        </button>
      </div>
      <div className="frame-body">
        <div className="frame-nav" role="tablist" aria-label={t.frame.workspace}>
          {VIEW_KEYS.map((key) => (
            <button
              key={key}
              type="button"
              role="tab"
              id={`frame-tab-${key}`}
              aria-controls="frame-panel"
              aria-selected={view === key}
              tabIndex={view === key ? 0 : -1}
              onClick={() => pick(key)}
              onKeyDown={(event) => {
                const index = VIEW_KEYS.indexOf(key);
                const next =
                  event.key === "ArrowRight" || event.key === "ArrowDown" ? VIEW_KEYS[(index + 1) % VIEW_KEYS.length]
                  : event.key === "ArrowLeft" || event.key === "ArrowUp" ? VIEW_KEYS[(index + VIEW_KEYS.length - 1) % VIEW_KEYS.length]
                  : event.key === "Home" ? VIEW_KEYS[0]
                  : event.key === "End" ? VIEW_KEYS[VIEW_KEYS.length - 1]
                  : undefined;
                if (next) {
                  event.preventDefault();
                  pick(next);
                  document.getElementById(`frame-tab-${next}`)?.focus();
                }
              }}
            >
              {t.frame.views[key].tab}
            </button>
          ))}
        </div>
        <div className="frame-view" id="frame-panel" role="tabpanel" aria-labelledby={`frame-tab-${view}`}>
          <p className="frame-label">{t.frame.workspace} / {current.tab}</p>
          <h3>{current.title}</h3>
          <div className="frame-rows" key={view}>
            {current.rows.map(([id, title, status], i) => (
              <Link href={`/preview/${view}`} key={id} style={{ "--i": i } as React.CSSProperties}>
                <span className={i === 0 ? "frame-check" : "frame-check-empty"} aria-hidden="true">{i === 0 ? <Check size={14} /> : <Circle size={14} />}</span>
                <span className="frame-id">{id}</span>
                <strong>{title}</strong>
                <small>{status}</small>
              </Link>
            ))}
          </div>
          <Link className="frame-more" href={`/preview/${view}`}>{t.frame.more}</Link>
        </div>
      </div>
    </div>
  );
}

type ShowKey = keyof typeof t.showcase.tabs;
const SHOW_KEYS = Object.keys(t.showcase.tabs) as ShowKey[];

/** Pick a part of the work and see the real screen: the way a product page lets you flip through what it does. */
function Showcase() {
  const [key, setKey] = useState<ShowKey>(SHOW_KEYS[0]!);
  return (
    <div className="site-show">
      <div className="site-show-tabs" role="tablist" aria-label={t.showcase.title}>
        {SHOW_KEYS.map((k) => (
          <button key={k} type="button" role="tab" id={`show-tab-${k}`} aria-controls={`show-panel-${k}`} aria-selected={key === k} tabIndex={key === k ? 0 : -1} onClick={() => setKey(k)}
            onKeyDown={(event) => {
              const index = SHOW_KEYS.indexOf(k);
              const next = event.key === "ArrowRight" ? SHOW_KEYS[(index + 1) % SHOW_KEYS.length] : event.key === "ArrowLeft" ? SHOW_KEYS[(index + SHOW_KEYS.length - 1) % SHOW_KEYS.length] : undefined;
              if (next) { event.preventDefault(); setKey(next); document.getElementById(`show-tab-${next}`)?.focus(); }
            }}>
            {t.showcase.tabs[k].label}
          </button>
        ))}
      </div>
      {SHOW_KEYS.map((k) => {
        const tab = t.showcase.tabs[k];
        // Every panel is in the page from the start, so the pictures and links are real markup
        // rather than something the browser builds later; the inactive ones are hidden.
        return (
          <div key={k} className="site-show-panel" id={`show-panel-${k}`} role="tabpanel" aria-labelledby={`show-tab-${k}`} hidden={key !== k}>
            <div className="site-show-copy">
              <h3>{tab.title}</h3>
              <p>{tab.body}</p>
              <ul>
                {tab.points.map((point) => <li key={point}><Check size={14} aria-hidden="true" />{point}</li>)}
              </ul>
              <Link href={`/preview/${k}`} className="site-show-open">{fill(t.showcase.open, { section: tab.label })} <ArrowRight size={14} aria-hidden="true" /></Link>
            </div>
            <figure className="site-show-shot">
              {/* A real screenshot of the sample workspace, refreshed with `pnpm site:shots`. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/site/${k}.png`} width={1280} height={800} alt={tab.alt} loading={k === SHOW_KEYS[0] ? "eager" : "lazy"} />
            </figure>
          </div>
        );
      })}
    </div>
  );
}

function Cell({ title, body, wide = false, children }: { title: string; body: string; wide?: boolean; children: React.ReactNode }) {
  return (
    <article className={wide ? "site-cell site-cell-wide" : "site-cell"}>
      <div>
        <h3>{title}</h3>
        <p>{body}</p>
      </div>
      <figure aria-hidden="true">{children}</figure>
    </article>
  );
}

/** Two weeks of a month, the way the Plan screen draws them. */
function CalendarFragment() {
  const c = t.product.calendar;
  const days: { n: number; today?: boolean; dot?: "ok" | "brand" | "warn" | "pink"; label?: string }[] = [
    { n: 14 }, { n: 15, dot: "brand", label: c.labels.freeze }, { n: 16 }, { n: 17, dot: "ok", label: c.labels.cnc }, { n: 18 }, { n: 19 }, { n: 20 },
    { n: 21, today: true, dot: "pink", label: c.labels.post }, { n: 22 }, { n: 23, dot: "warn" }, { n: 24 }, { n: 25 }, { n: 26, dot: "brand", label: c.labels.regional }, { n: 27 },
  ];
  return (
    <div className="cell-cal">
      {c.days.map((day) => <span key={day} className="is-head">{day}</span>)}
      {days.map((day) => (
        <span key={day.n} className={day.today ? "is-today" : undefined}>
          {day.n}
          {day.label ? <em>{day.label}</em> : day.dot ? <i className={day.dot === "ok" ? "is-ok" : day.dot === "brand" ? "is-brand" : day.dot === "warn" ? "is-warn" : undefined} /> : null}
        </span>
      ))}
    </div>
  );
}

/** Best time over four versions, and the three figures the Car screen leads with. */
function VersionsFragment() {
  const v = t.product.versions;
  const points = [[8, 40], [54, 30], [100, 24], [146, 12]];
  const path = points.map(([x, y], i) => `${i === 0 ? "M" : "L"}${x} ${y}`).join(" ");
  return (
    <div>
      <svg viewBox="0 0 154 48" width="100%" height="48" aria-hidden="true">
        <path d={`${path} L146 48 L8 48 Z`} fill="var(--accent)" />
        <path d={path} fill="none" stroke="var(--foreground)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        {points.map(([x, y], i) => <circle key={x} cx={x} cy={y} r={i === points.length - 1 ? 3 : 2} fill={i === points.length - 1 ? "var(--foreground)" : "var(--background)"} stroke="var(--foreground)" strokeWidth="1.5" />)}
      </svg>
      <div className="cell-stats">
        {v.stats.map(([value, label]) => <div key={label}><b>{value}</b><span>{label}</span></div>)}
      </div>
    </div>
  );
}

function RulesFragment() {
  const r = t.product.rules;
  return (
    <div className="cell-rules">
      {r.rows.map(([name, detail, result]) => (
        <div key={name}>
          <span>{name}</span>
          <small>{detail}</small>
          <span className={result === "pass" ? "cell-pill cell-pill-ok" : "cell-pill cell-pill-warn"}>{result === "pass" ? r.pass : result}</span>
        </div>
      ))}
    </div>
  );
}

function MoneyFragment() {
  return (
    <div className="cell-meters">
      {t.product.money.meters.map(([label, figure, pct]) => (
        <div key={String(label)}>
          <span>{label}<b>{figure}</b></span>
          <i style={{ "--w": `${pct}%` } as React.CSSProperties} />
        </div>
      ))}
    </div>
  );
}

/** A parked session as the next person finds it: what was done, and the step they start on. */
function SessionFragment({ week }: { week: number[] }) {
  const s = t.product.session;
  const most = Math.max(1, ...week);
  return (
    <div className="cell-session">
      <div className="cell-park">
        <span className="cell-park-head">
          <b>{s.part}</b>
          <small>{s.minutes}</small>
        </span>
        <span>{s.did}</span>
        <span className="cell-park-next">
          <em>{s.nextLabel}</em>
          {s.next}
        </span>
      </div>
      <div className="cell-week">
        <small>{s.week}</small>
        <span>
          {week.map((minutes, index) => (
            <i key={index} style={{ "--h": minutes / most } as React.CSSProperties} />
          ))}
        </span>
      </div>
    </div>
  );
}

/** One of the workspace's own tips, the way it appears on a part waiting on the printer. */
function TipFragment() {
  const copy = (messages.tips.items as Record<string, { title: string; body: string }>)[t.product.tips.tip];
  return (
    <div className="cell-tip">
      <small>{messages.tips.areas.making}</small>
      <b>{copy?.title}</b>
      <span>{copy?.body}</span>
    </div>
  );
}
