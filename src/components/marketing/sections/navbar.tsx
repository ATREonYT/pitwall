"use client";

import { Menu } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Wordmark } from "@/components/ui/wordmark";
import { siteConfig } from "@/config/site";
import { messages } from "@/lib/messages";

const t = messages.marketing.nav;

const links = [
  { text: t.product, href: siteConfig.links.product },
  { text: t.ai, href: siteConfig.links.ai },
  { text: t.free, href: siteConfig.links.sponsors },
];

/** Floating pill navbar. */
export function MarketingNavbar() {
  const reduced = useReducedMotion();
  return (
    <header className="fixed inset-x-0 top-0 z-50 px-4 pt-4">
      <motion.div
        initial={reduced ? false : { opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        className="bg-background/70 mx-auto flex max-w-5xl items-center justify-between rounded-full border py-2 pr-2 pl-4 backdrop-blur-xl"
      >
        <div className="flex items-center gap-8">
          <Wordmark href="/" />
          <nav className="hidden items-center gap-6 md:flex" aria-label={t.menuTitle}>
            {links.map((link) => (
              <a key={link.href} href={link.href} className="text-muted-foreground hover:text-foreground text-sm font-medium transition-colors">
                {link.text}
              </a>
            ))}
          </nav>
        </div>
        <div className="flex items-center gap-1">
          <Button variant="ghost" className="hidden rounded-full md:inline-flex" asChild>
            <Link href={siteConfig.links.login}>{t.signIn}</Link>
          </Button>
          <Button className="rounded-full" asChild>
            <a href={siteConfig.links.beta}>{t.beta}</a>
          </Button>
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="rounded-full md:hidden">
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
        </div>
      </motion.div>
    </header>
  );
}
