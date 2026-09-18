import Link from "next/link";
import { siteConfig } from "@/config/site";
import { messages } from "@/lib/messages";

const t = messages.marketing;

/** Footer: small links, then the wordmark as big as the page, like the reference. */
export function MarketingFooter() {
  const rows = [
    [
      { text: t.nav.product, href: siteConfig.links.product },
      { text: t.nav.ai, href: siteConfig.links.ai },
      { text: t.nav.free, href: siteConfig.links.sponsors },
    ],
    [
      { text: t.footer.beta, href: siteConfig.links.beta },
      { text: t.nav.signIn, href: siteConfig.links.login },
    ],
    [
      { text: t.footer.privacy, href: siteConfig.links.privacy },
      { text: t.footer.terms, href: siteConfig.links.terms },
    ],
  ];
  return (
    <footer className="bg-sidebar relative overflow-hidden px-5 pt-16 sm:px-8 lg:px-12">
      <div className="mx-auto flex max-w-7xl flex-col gap-14">
        <div className="label-mono flex flex-wrap justify-between gap-x-10 gap-y-6">
          {rows.map((row, index) => (
            <nav key={index} className="flex flex-wrap gap-x-6 gap-y-3">
              {row.map((link) =>
                link.href.startsWith("#") ? (
                  <a key={link.href + link.text} href={link.href} className="text-muted-foreground hover:text-foreground transition-colors">
                    {link.text}
                  </a>
                ) : (
                  <Link key={link.href + link.text} href={link.href} prefetch={false} className="text-muted-foreground hover:text-foreground transition-colors">
                    {link.text}
                  </Link>
                ),
              )}
            </nav>
          ))}
        </div>
        <p className="text-muted-foreground text-xs">
          {t.footer.copyright} · {t.footer.independent}
        </p>
      </div>
      <p aria-hidden="true" className="display-caps from-foreground to-muted-foreground/40 -mb-[0.16em] bg-linear-to-b bg-clip-text text-center text-[clamp(4rem,16.5vw,15rem)] leading-none whitespace-nowrap text-transparent select-none">
        {messages.app.name}
      </p>
    </footer>
  );
}
