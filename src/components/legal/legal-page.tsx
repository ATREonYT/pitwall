import Link from "next/link";
import { Callout } from "@/components/workspace/callout";
import { Wordmark } from "@/components/ui/wordmark";
import { fill, messages } from "@/lib/messages";

const t = messages.legal;

/** Plain statements in plain English, one page each, dated from the build so they cannot go stale silently. */
export function LegalPage({ kind }: { kind: "privacy" | "terms" }) {
  const page = t[kind];
  const updated = new Date().toISOString().slice(0, 10);
  return (
    <main className="bg-background min-h-svh px-4 py-8 sm:px-6 sm:py-12">
      <article className="mx-auto flex max-w-2xl flex-col gap-6">
        <Wordmark href="/" />
        <header className="flex flex-col gap-2">
          <h1 className="page-title">{page.title}</h1>
          <p className="text-muted-foreground text-sm">{page.intro}</p>
          <p className="num text-muted-foreground/70 text-xs">{fill(t.updated, { date: updated })}</p>
        </header>
        <Callout tone="warn">{t.draft}</Callout>
        {page.sections.map((section) => (
          <section key={section.h} className="flex flex-col gap-1.5">
            <h2 className="section-title">{section.h}</h2>
            <p className="text-sm leading-relaxed">{section.p}</p>
          </section>
        ))}
        <p className="text-muted-foreground text-xs">{t.contact}</p>
        <nav className="text-muted-foreground flex gap-4 text-xs" aria-label="Legal">
          <Link href="/privacy" className="hover:text-foreground">{t.privacy.title}</Link>
          <Link href="/terms" className="hover:text-foreground">{t.terms.title}</Link>
          <Link href="/" className="hover:text-foreground">{messages.notFound.home}</Link>
        </nav>
      </article>
    </main>
  );
}
