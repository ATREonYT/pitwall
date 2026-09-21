"use client";

import { ArrowRight, Check, Circle, Menu, Pause, Play, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { BetaForm } from "@/components/marketing/beta-form";
import { Wordmark } from "@/components/ui/wordmark";
import { fill, messages } from "@/lib/messages";
import type { RegionOption } from "@/lib/regions";

const t = messages.site;
type ViewKey = keyof typeof t.frame.views;
const VIEW_KEYS = Object.keys(t.frame.views) as ViewKey[];
const TOUR_STEP_MS = 6000;

/**
 * The public site: a white page that leads with the product. One headline, one sentence, one
 * primary action, then the workspace itself in a frame, then four honest fragments of it, then
 * the early-access form. Everything arrives once, top to bottom, and then holds still.
 */
export function Landing({ regions }: { regions: RegionOption[] }) {
  const [menu, setMenu] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <main className="site" id="top">
      <header className="site-nav" data-scrolled={scrolled}>
        <div className="site-wrap flex w-full items-center gap-7" style={{ position: "relative" }}>
          <Wordmark href="/" />
          <nav className="site-nav-links" aria-label="Main navigation">
            <a href="#product">{t.nav.product}</a>
            <a href="#beta">{t.nav.early}</a>
          </nav>
          <div className="site-nav-actions">
            <Link href="/login" className="site-button site-button-quiet">{t.nav.signIn}</Link>
            <Link href="/preview" className="site-button site-button-ink">{t.nav.open}</Link>
            <button type="button" className="site-menu-button" aria-label={menu ? t.nav.close : t.nav.menu} aria-expanded={menu} onClick={() => setMenu(!menu)}>
              {menu ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
          {menu && (
            <div className="site-menu">
              <a href="#product" onClick={() => setMenu(false)}>{t.nav.product}</a>
              <a href="#beta" onClick={() => setMenu(false)}>{t.nav.early}</a>
              <Link href="/login">{t.nav.signIn}</Link>
            </div>
          )}
        </div>
      </header>

      <section className="site-hero">
        <div className="site-wrap">
          <h1 data-in style={{ "--i": 0 } as React.CSSProperties}>
            {t.hero.lines[0]}
            <br />
            {t.hero.lines[1]}
          </h1>
          <p data-in style={{ "--i": 1 } as React.CSSProperties}>{t.hero.lead}</p>
          <div className="site-cta" data-in style={{ "--i": 2 } as React.CSSProperties}>
            <Link href="/preview" className="site-button site-button-ink site-button-lg">{t.hero.primary}</Link>
            <a href="#beta" className="site-button site-button-outline site-button-lg">{t.hero.secondary}</a>
          </div>
        </div>
      </section>

      <section className="site-frame-wrap" aria-label={t.frame.workspace}>
        <div className="site-wrap" data-in style={{ "--i": 3 } as React.CSSProperties}>
          <Frame />
        </div>
      </section>

      <section id="product" className="site-section">
        <div className="site-wrap">
          <h2>{t.showcase.title}</h2>
          <p>{t.showcase.lead}</p>
          <Showcase />
        </div>
      </section>

      <section className="site-section">
        <div className="site-wrap">
          <h2>{t.product.title}</h2>
          <p>{t.product.lead}</p>
          <div className="site-grid">
            <Cell wide title={t.product.calendar.title} body={t.product.calendar.body}><CalendarFragment /></Cell>
            <Cell title={t.product.versions.title} body={t.product.versions.body}><VersionsFragment /></Cell>
            <Cell title={t.product.rules.title} body={t.product.rules.body}><RulesFragment /></Cell>
            <Cell wide title={t.product.money.title} body={t.product.money.body}><MoneyFragment /></Cell>
          </div>
        </div>
      </section>

      <section className="site-section">
        <div className="site-wrap">
          <h2>{t.steps.title}</h2>
          <ol className="site-steps">
            {t.steps.items.map(([name, body], i) => (
              <li key={name}>
                <span className="site-step-n">{String(i + 1).padStart(2, "0")}</span>
                <strong>{name}</strong>
                <p>{body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="site-section">
        <div className="site-wrap">
          <h2>{t.faq.title}</h2>
          <dl className="site-faq">
            {t.faq.items.map(([q, a]) => (
              <div key={q}>
                <dt>{q}</dt>
                <dd>{a}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section id="beta" className="site-beta">
        <div className="site-wrap">
          <div className="site-beta-panel">
            <div>
              <h2>{t.beta.title}</h2>
              <p>{t.beta.lead}</p>
            </div>
            <BetaForm regions={regions} />
          </div>
        </div>
      </section>

      <footer className="site-footer">
        <div className="site-wrap">
          <Wordmark href="/" />
          <span>{t.footer.tagline}</span>
          <span className="site-copyright">© {new Date().getFullYear()} {messages.app.name}</span>
          <Link href="/privacy">{t.footer.privacy}</Link>
          <Link href="/terms">{t.footer.terms}</Link>
          <a href="#top">{t.footer.top}</a>
        </div>
      </footer>
    </main>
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
