import Link from "next/link";
import { Mark } from "@/components/ui/wordmark";
import { siteConfig } from "@/config/site";
import { messages } from "@/lib/messages";

const t = messages.marketing;

export function MarketingFooter() {
  const columns = [
    { title: t.footer.product, links: [{ text: t.nav.product, href: siteConfig.links.product }, { text: t.nav.ai, href: siteConfig.links.ai }, { text: t.nav.free, href: siteConfig.links.sponsors }] },
    { title: t.footer.legal, links: [{ text: t.footer.privacy, href: siteConfig.links.privacy }, { text: t.footer.terms, href: siteConfig.links.terms }] },
    { title: t.footer.contact, links: [{ text: t.footer.beta, href: siteConfig.links.beta }, { text: t.nav.signIn, href: siteConfig.links.login }] },
  ];
  return (
    <footer className="overflow-hidden px-4 pt-12 pb-6">
      <div className="mx-auto flex max-w-6xl flex-col gap-10">
        <div className="grid grid-cols-2 gap-8 border-t pt-10 sm:grid-cols-4">
          <div className="col-span-2 flex flex-col gap-3 sm:col-span-1">
            <Mark className="text-brand size-6" />
            <p className="text-muted-foreground max-w-[26ch] text-sm">{t.footer.tagline}</p>
          </div>
          {columns.map((column) => (
            <div key={column.title} className="flex flex-col gap-2.5">
              <h3 className="label-mono text-muted-foreground">{column.title}</h3>
              {column.links.map((link) =>
                link.href.startsWith("#") ? (
                  <a key={link.href + link.text} href={link.href} className="text-foreground/80 hover:text-foreground text-sm">
                    {link.text}
                  </a>
                ) : (
                  <Link key={link.href + link.text} href={link.href} className="text-foreground/80 hover:text-foreground text-sm">
                    {link.text}
                  </Link>
                ),
              )}
            </div>
          ))}
        </div>
        <p aria-hidden="true" className="font-display text-foreground/[0.08] -mb-[0.1em] text-[clamp(4rem,20vw,18rem)] leading-[0.85] tracking-[-0.04em] select-none">
          {messages.app.name}
        </p>
        <div className="text-muted-foreground flex flex-col gap-2 border-t pt-4 text-xs sm:flex-row sm:items-center sm:justify-between">
          <span>
            {t.footer.copyright} · {t.footer.independent}
          </span>
          <a href="#top" className="hover:text-foreground">
            {t.footer.backToTop}
          </a>
        </div>
      </div>
    </footer>
  );
}
