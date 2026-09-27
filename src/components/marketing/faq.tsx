import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { SiteFooter, SiteHeader } from "@/components/marketing/site-chrome";
import { messages } from "@/lib/messages";

const t = messages.site;

/** Every question teams ask, on a page of its own so the front page can stay short. */
export function Faq() {
  return (
    <main className="site" id="top">
      <SiteHeader />
      <section className="site-section faq-page">
        <div className="site-wrap">
          <span className="site-eyebrow">{t.faq.eyebrow}</span>
          <h1>{t.faq.title}</h1>
          <p>{t.faq.lead}</p>
          <dl className="site-faq">
            {t.faq.items.map(([question, answer]) => (
              <div key={question}>
                <dt>{question}</dt>
                <dd>{answer}</dd>
              </div>
            ))}
          </dl>
          <div className="site-cta faq-cta">
            <Link href="/#beta" className="site-button site-button-ink site-button-lg">
              {t.nav.early}
            </Link>
            <Link href="/guide" className="site-button site-button-outline site-button-lg">
              {t.nav.resourcesMenu.items.guide.title}
              <ArrowRight size={15} strokeWidth={1.75} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>
      <SiteFooter />
    </main>
  );
}
