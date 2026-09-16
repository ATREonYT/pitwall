"use client";

import { Menu } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Wordmark } from "@/components/ui/wordmark";
import { Navbar as NavbarComponent, NavbarLeft, NavbarRight } from "@/components/marketing/ui/navbar";
import { siteConfig } from "@/config/site";
import { messages } from "@/lib/messages";

const t = messages.marketing.nav;

const links = [
  { text: t.inside, href: siteConfig.links.modules },
  { text: t.points, href: siteConfig.links.points },
  { text: t.ai, href: siteConfig.links.ai },
  { text: t.sponsors, href: siteConfig.links.sponsors },
];

export function MarketingNavbar() {
  return (
    <header className="sticky top-0 z-50 -mb-4 px-4 pb-4">
      <div className="fade-bottom bg-background/70 absolute left-0 h-24 w-full backdrop-blur-lg"></div>
      <div className="max-w-container relative mx-auto">
        <NavbarComponent>
          <NavbarLeft>
            <Wordmark href="/" />
            <nav className="hidden items-center gap-6 md:flex" aria-label={t.menuTitle}>
              {links.map((link) => (
                <a key={link.href} href={link.href} className="text-muted-foreground hover:text-foreground text-sm font-medium transition-colors">
                  {link.text}
                </a>
              ))}
            </nav>
          </NavbarLeft>
          <NavbarRight>
            <Link href={siteConfig.links.login} className="hidden text-sm md:block">
              {t.signIn}
            </Link>
            <Button asChild>
              <a href={siteConfig.links.beta}>{t.beta}</a>
            </Button>
            <Sheet>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="shrink-0 md:hidden">
                  <Menu className="size-5" />
                  <span className="sr-only">{t.menu}</span>
                </Button>
              </SheetTrigger>
              <SheetContent side="right">
                <SheetTitle className="sr-only">{t.menuTitle}</SheetTitle>
                <nav className="grid gap-6 p-6 text-lg font-medium">
                  {links.map((link) => (
                    <a key={link.href} href={link.href} className="text-muted-foreground hover:text-foreground">
                      {link.text}
                    </a>
                  ))}
                  <Link href={siteConfig.links.login} className="text-muted-foreground hover:text-foreground">
                    {t.signIn}
                  </Link>
                </nav>
              </SheetContent>
            </Sheet>
          </NavbarRight>
        </NavbarComponent>
      </div>
    </header>
  );
}
