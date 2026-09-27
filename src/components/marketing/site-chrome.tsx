"use client";

import { ArrowRight, BookOpen, CircleHelp, Compass, Menu, Scale, X, type LucideIcon } from "lucide-react";
import { motion, useScroll, useTransform } from "motion/react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { MenuBar, NavMenu } from "@/components/marketing/nav-menu";
import { NAV_ICONS } from "@/components/shell/nav-icons";
import { Wordmark } from "@/components/ui/wordmark";
import { splitName } from "@/lib/brand";
import { messages } from "@/lib/messages";
import type { NavKey } from "@/lib/nav";
import { startTour } from "@/lib/tour";

const t = messages.site;
const PRODUCT_KEYS = ["today", "plan", "car", "race", "money", "marketing", "pitch", "portfolio", "chat"] as const satisfies readonly NavKey[];
const RESOURCES: { key: keyof typeof t.nav.resourcesMenu.items; href: string; icon: LucideIcon; tour?: boolean }[] = [
  { key: "guide", href: "/guide", icon: BookOpen },
  { key: "judging", href: "/guide#judging", icon: Scale },
  { key: "tutorial", href: "/preview/today?tour=1", icon: Compass, tour: true },
  { key: "faq", href: "/faq", icon: CircleHelp },
];

/**
 * The public site's header. Product and Resources open on hover (tap on a phone, Enter or Arrow
 * Down on a keyboard); the phone menu lists the same things in two groups.
 */
export function SiteHeader() {
  const [menu, setMenu] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header className="site-nav" data-scrolled={scrolled}>
      <div className="site-wrap flex w-full items-center gap-7" style={{ position: "relative" }}>
        <Wordmark href="/" />
        <MenuBar label={t.nav.main} className="site-nav-links">
          <NavMenu label={t.nav.product} width="min(58rem, calc(100vw - 188px))">
            <ProductPanel />
          </NavMenu>
          <NavMenu label={t.nav.resources} width="26rem">
            <ResourcesPanel />
          </NavMenu>
          <Link href="/pricing" className="site-nav-link">{t.nav.pricing}</Link>
          <Link href="/#beta" className="site-nav-link">{t.nav.early}</Link>
        </MenuBar>
        <div className="site-nav-actions">
          <Link href="/login" className="site-button site-button-quiet">{t.nav.signIn}</Link>
          <Link href="/preview" className="site-button site-button-ink">{t.nav.open}</Link>
          <button type="button" className="site-menu-button" aria-label={menu ? t.nav.close : t.nav.menu} aria-expanded={menu} onClick={() => setMenu(!menu)}>
            {menu ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
        {menu && (
          <div className="site-menu">
            <p className="site-menu-group">{t.nav.product}</p>
            {PRODUCT_KEYS.map((key) => (
              <Link key={key} href={`/preview/${key}`} onClick={() => setMenu(false)}>{t.nav.productMenu.items[key].title}</Link>
            ))}
            <p className="site-menu-group">{t.nav.resources}</p>
            {RESOURCES.map((item) => (
              <Link key={item.key} href={item.href} onClick={() => { if (item.tour) startTour(); setMenu(false); }}>{t.nav.resourcesMenu.items[item.key].title}</Link>
            ))}
            <Link href="/pricing" onClick={() => setMenu(false)}>{t.nav.pricing}</Link>
            <Link href="/#beta" onClick={() => setMenu(false)}>{t.nav.early}</Link>
            <Link href="/login" className="site-menu-signin">{t.nav.signIn}</Link>
          </div>
        )}
      </div>
    </header>
  );
}

function ProductPanel() {
  const m = t.nav.productMenu;
  return (
    <div className="menu-product">
      <div>
        <p className="menu-label">{m.label}</p>
        <ul className="menu-list menu-list-3">
          {PRODUCT_KEYS.map((key) => {
            const Icon = NAV_ICONS[key];
            return (
              <li key={key}>
                <Link href={`/preview/${key}`} className="menu-item">
                  <span className="menu-icon" aria-hidden="true"><Icon /></span>
                  <span>
                    <strong>{m.items[key].title}</strong>
                    <small>{m.items[key].body}</small>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
      <Link href="/preview/today?tour=1" onClick={() => startTour()} className="menu-feature">
        <span className="menu-feature-art">
          {/* The sample car, rendered from its own model by `pnpm site:graphics`. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/site/car-card.jpg" alt={m.featured.alt} width={640} height={400} loading="lazy" />
        </span>
        <strong>{m.featured.title}</strong>
        <small>{m.featured.body}</small>
        <span className="menu-feature-cta">{m.featured.cta} <ArrowRight size={14} aria-hidden="true" /></span>
      </Link>
    </div>
  );
}

function ResourcesPanel() {
  const m = t.nav.resourcesMenu;
  return (
    <div>
      <p className="menu-label">{m.label}</p>
      <ul className="menu-list">
        {RESOURCES.map((item) => {
          const Icon = item.icon;
          return (
            <li key={item.key}>
              <Link href={item.href} className="menu-item" onClick={item.tour ? () => startTour() : undefined}>
                <span className="menu-icon" aria-hidden="true"><Icon /></span>
                <span>
                  <strong>{m.items[item.key].title}</strong>
                  <small>{m.items[item.key].body}</small>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="site-wrap">
        <Wordmark href="/" />
        <span>{t.footer.tagline}</span>
        <span className="site-copyright">© {new Date().getFullYear()} {messages.app.name}</span>
        <Link href="/guide">{t.nav.resourcesMenu.items.guide.title}</Link>
        <Link href="/pricing">{t.footer.pricing}</Link>
        <Link href="/faq">{t.footer.faq}</Link>
        <Link href="/privacy">{t.footer.privacy}</Link>
        <Link href="/terms">{t.footer.terms}</Link>
        <a href="#top">{t.footer.top}</a>
      </div>
      <FooterMark />
    </footer>
  );
}

/**
 * The name, the width of the page, rising into place as the footer arrives: the last thing on
 * the site, set like the name on a timing board. Drawn as SVG so it fits the width exactly at
 * any size; the real, readable name is the wordmark above it. With reduced motion it simply
 * stands there (stage.css).
 */
function FooterMark() {
  const ref = useRef<HTMLDivElement>(null);
  const [sub, one] = splitName(messages.app.name);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end end"] });
  const rise = useTransform(scrollYProgress, [0, 1], ["translate3d(0, 42%, 0)", "translate3d(0, 0%, 0)"]);
  return (
    <div ref={ref} className="site-mark" aria-hidden="true">
      {/* Standing on the bottom edge of the page, feet and all: cut any lower and the E reads as an F. The weight split carries on from the wordmark. */}
      <motion.svg viewBox="0 0 1000 188" style={{ transform: rise }}>
        <defs>
          <linearGradient id="site-mark-fill" x1="0" x2="0" y1="4" y2="188" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="var(--foreground)" />
            <stop offset="1" stopColor="var(--foreground)" stopOpacity="0.22" />
          </linearGradient>
        </defs>
        <text x="0" y="184" textLength="1000" lengthAdjust="spacing" fill="url(#site-mark-fill)">
          <tspan fontWeight={800}>{sub.toUpperCase()}</tspan>
          <tspan fontWeight={300}>{one.toUpperCase()}</tspan>
        </text>
      </motion.svg>
    </div>
  );
}
