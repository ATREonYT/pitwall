import { Check } from "lucide-react";
import Link from "next/link";
import { SiteFooter, SiteHeader } from "@/components/marketing/site-chrome";
import { formatPrice, FREE_LIMITS, PRICES, PRO_LIMITS } from "@/lib/billing/plans";
import { fill, messages } from "@/lib/messages";

const p = messages.pricing;
const b = messages.billing;

/**
 * The public pricing page. Two plans side by side, both for the whole team: Free, which runs a
 * season, and Pro, which a teacher or mentor switches on in the workspace when the team is ready
 * for it. The questions underneath are the ones a school asks before it pays for anything.
 */
export function Pricing() {
  const free = b.freeList.map((item) => fill(item, { count: FREE_LIMITS.versions3d, questions: FREE_LIMITS.questions }));
  const pro = b.proList.map((item) => fill(item, { questions: PRO_LIMITS.questions }));
  return (
    <main className="site" id="top">
      <SiteHeader />

      <section className="site-hero pricing-hero">
        <div className="site-wrap">
          <div className="site-hero-copy">
            <span className="guide-kicker" data-in style={{ "--i": 0 } as React.CSSProperties}>
              {p.eyebrow}
            </span>
            <h1 data-in style={{ "--i": 0 } as React.CSSProperties}>
              {p.heading}
            </h1>
            <p data-in style={{ "--i": 1 } as React.CSSProperties}>
              {p.lead}
            </p>
          </div>
        </div>
      </section>

      <section className="site-section pricing-plans">
        <div className="site-wrap">
          <div className="pricing-grid" data-in style={{ "--i": 2 } as React.CSSProperties}>
            <article className="pricing-card">
              <h2>{p.freeName}</h2>
              <p className="pricing-price">{p.freePrice}</p>
              <p className="pricing-note">{p.freeNote}</p>
              <Link href="/preview" className="site-button site-button-outline site-button-lg">
                {p.freeCta}
              </Link>
              <ul>
                {free.map((item) => (
                  <li key={item}>
                    <Check size={16} aria-hidden="true" />
                    {item}
                  </li>
                ))}
              </ul>
            </article>
            <article className="pricing-card pricing-card-pro">
              <h2>{p.proName}</h2>
              <p className="pricing-price">
                {fill(b.perMonth, { price: formatPrice(PRICES.monthly) })}
              </p>
              <p className="pricing-note">
                {p.proNote} · {fill(p.or, { price: formatPrice(PRICES.yearly) })}
              </p>
              <Link href="/login" className="site-button site-button-ink site-button-lg">
                {p.proCta}
              </Link>
              <p className="pricing-includes">{p.proIncludes}</p>
              <ul>
                {pro.map((item) => (
                  <li key={item}>
                    <Check size={16} aria-hidden="true" />
                    {item}
                  </li>
                ))}
              </ul>
            </article>
          </div>
          <p className="pricing-small">{b.yours}</p>
        </div>
      </section>

      <section className="site-section">
        <div className="site-wrap">
          <h2>{p.faqTitle}</h2>
          <dl className="site-faq">
            {p.faq.map((item) => (
              <div key={item.q}>
                <dt>{item.q}</dt>
                <dd>{item.a}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}
