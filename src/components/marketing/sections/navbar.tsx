"use client";

import { Menu } from "lucide-react";
import { useMotionValueEvent, useScroll } from "motion/react";
import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Wordmark } from "@/components/ui/wordmark";
import { siteConfig } from "@/config/site";
import { messages } from "@/lib/messages";
import { cn } from "@/lib/utils";

const t = messages.marketing.nav;
const links = [
  { text: t.product, href: siteConfig.links.product },
  { text: t.ai, href: siteConfig.links.ai },
  { text: t.free, href: siteConfig.links.sponsors },
];

/** Slim top bar: transparent over the hero, a dark glass strip once you scroll. */
export function MarketingNavbar() {
  const { scrollY } = useScroll();
  const [solid, setSolid] = useState(false);
  useMotionValueEvent(scrollY, "change", (latest) => setSolid(latest > 24));
  return (
    <header className={cn("fixed inset-x-0 top-0 z-50 transition-colors duration-300", solid ? "bg-sidebar/80 border-b backdrop-blur-xl" : "border-b border-transparent")}>
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 sm:px-8">
        <Wordmark href="/" />
        <nav className="label-mono hidden items-center gap-7 md:flex" aria-label={t.menuTitle}>
          {links.map((link) => (
            <a key={link.href} href={link.href} className="text-muted-foreground hover:text-foreground transition-colors">
              {link.text}
            </a>
          ))}
          <Link href="/app/today" className="text-muted-foreground hover:text-foreground transition-colors">
            {t.workspace}
          </Link>
          <Link href={siteConfig.links.login} className="text-muted-foreground hover:text-foreground transition-colors">
            {t.signIn}
          </Link>
        </nav>
        <div className="flex items-center gap-2">
          <Button size="sm" className="rounded-full px-4" asChild>
            <a href={siteConfig.links.beta}>{t.beta}</a>
          </Button>
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon-sm" className="rounded-full md:hidden">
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
                <Link href="/app/today" className="text-muted-foreground hover:text-foreground">
                  {t.workspace}
                </Link>
                <Link href={siteConfig.links.login} className="text-muted-foreground hover:text-foreground">
                  {t.signIn}
                </Link>
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
