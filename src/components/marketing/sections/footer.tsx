import Link from "next/link";
import { Wordmark } from "@/components/ui/wordmark";
import { Footer, FooterBottom, FooterColumn, FooterContent } from "@/components/marketing/ui/footer";
import { siteConfig } from "@/config/site";
import { messages } from "@/lib/messages";

const t = messages.marketing;

export function MarketingFooter() {
  const columns = [
    {
      title: t.footer.product,
      links: [
        { text: t.nav.inside, href: siteConfig.links.modules },
        { text: t.nav.points, href: siteConfig.links.points },
        { text: t.nav.ai, href: siteConfig.links.ai },
      ],
    },
    {
      title: t.footer.legal,
      links: [
        { text: t.footer.privacy, href: siteConfig.links.privacy },
        { text: t.footer.terms, href: siteConfig.links.terms },
      ],
    },
    {
      title: t.footer.contact,
      links: [{ text: t.footer.beta, href: siteConfig.links.beta }],
    },
  ];
  return (
    <footer className="bg-background w-full px-4">
      <div className="max-w-container mx-auto">
        <Footer>
          <FooterContent>
            <FooterColumn className="col-span-2 sm:col-span-3 md:col-span-2">
              <Wordmark href="/" />
              <p className="text-muted-foreground max-w-[32ch] text-sm">{siteConfig.description}</p>
            </FooterColumn>
            {columns.map((column) => (
              <FooterColumn key={column.title}>
                <h3 className="text-md pt-1 font-semibold">{column.title}</h3>
                {column.links.map((link) =>
                  link.href.startsWith("#") ? (
                    <a key={link.href} href={link.href} className="text-muted-foreground hover:text-foreground text-sm">
                      {link.text}
                    </a>
                  ) : (
                    <Link key={link.href} href={link.href} className="text-muted-foreground hover:text-foreground text-sm">
                      {link.text}
                    </Link>
                  ),
                )}
              </FooterColumn>
            ))}
          </FooterContent>
          <FooterBottom>
            <div>{t.footer.copyright}</div>
          </FooterBottom>
        </Footer>
      </div>
    </footer>
  );
}
