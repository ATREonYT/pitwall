import Link from "next/link";
import { buttonClasses } from "@/components/ui/button";
import { Wordmark } from "@/components/ui/wordmark";
import { messages } from "@/lib/messages";

// TODO(T36): replace this stub with the full marketing page ported from docs/reference/landing-prototype.html.
export default function LandingPage() {
  const t = messages.marketing;
  return (
    <main className="mx-auto flex min-h-dvh max-w-270 flex-col px-4 py-6 lg:px-5">
      <Wordmark href="/" />
      <section className="flex flex-1 flex-col justify-center py-16">
        <h1 className="max-w-[14ch] text-48 font-extrabold lg:text-64">
          {t.headline} <em className="not-italic text-accent">{t.headlineAccent}</em>
        </h1>
        <p className="mt-5 max-w-[56ch] text-18 text-muted">{t.lede}</p>
        <div className="mt-8">
          <Link href="/app/today" className={buttonClasses("primary")}>
            {t.cta}
          </Link>
        </div>
      </section>
      <footer className="border-t border-line py-6 text-12 text-muted">{t.disclaimer}</footer>
    </main>
  );
}
