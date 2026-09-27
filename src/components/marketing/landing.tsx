"use client";

import { ArrowRight, Check } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { BetaForm } from "@/components/marketing/beta-form";
import { Levers, leversLabel } from "@/components/marketing/levers";
import { Count, FillText, Lines, useReveal } from "@/components/marketing/motion";
import { SiteFooter, SiteHeader } from "@/components/marketing/site-chrome";
import { Stage } from "@/components/marketing/stage";
import { fill, messages } from "@/lib/messages";
import type { RaceSample } from "@/lib/race/sample";
import type { RegionOption } from "@/lib/regions";
import { AREAS, AREA_POINTS, PHASES, PLAYS } from "@/lib/season/playbook";

const t = messages.site;

/**
 * The public site, kept to four things. A dark stage with the sample team's car on it, held while
 * the car turns, then a cobalt panel that slides over it with what the product does. After that
 * the page is white again: the real screens, one from each place in the workspace; three things
 * that change when the whole team works from one plan; and a dark panel to ask for early access.
 * How a season is scored lives in the season guide and the questions on a page of their own.
 * Things arrive once as they come into view and then hold still; with reduced motion they simply
 * appear.
 */
export function Landing({ regions, race, work }: { regions: RegionOption[]; race: RaceSample; /** Minutes logged on the sample car each day, oldest first. */ work: number[] }) {
  const o = t.product;
  return (
    <main className="site" id="top">
      <SiteHeader />

      <Stage>
        <Statement />
      </Stage>

      <Section id="product" eyebrow={t.showcase.eyebrow} title={t.showcase.title} lead={t.showcase.lead}>
        <Showcase />
      </Section>

      <Section id="outcomes" eyebrow={o.eyebrow} title={o.title} lead={o.lead}>
        <div className="site-grid site-grid-three">
          <Cell title={o.worth.title} body={o.worth.body} label={leversLabel(race)}>
            <Levers race={race} />
          </Cell>
          <Cell title={o.session.title} body={o.session.body}>
            <SessionFragment week={work} />
          </Cell>
          <Cell title={o.rules.title} body={o.rules.body}>
            <RulesFragment />
          </Cell>
        </div>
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
 * scrolls, three figures from the playbook itself that count up once as they arrive, and the way
 * into the season guide.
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
            <Link href="/faq" className="beta-faq rv" style={{ "--i": 3 } as React.CSSProperties}>
              {t.beta.faq}
              <ArrowRight size={14} strokeWidth={1.75} aria-hidden="true" />
            </Link>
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

/** One outcome: what changes, in a line, and the product's own picture of it. `label` reads the picture out when its figures matter. */
function Cell({ title, body, label, children }: { title: string; body: string; label?: string; children: React.ReactNode }) {
  return (
    <article className="site-cell">
      <div>
        <h3>{title}</h3>
        <p>{body}</p>
      </div>
      {label ? (
        <figure role="img" aria-label={label}>
          <div aria-hidden="true">{children}</div>
        </figure>
      ) : (
        <figure aria-hidden="true">{children}</figure>
      )}
    </article>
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
