import type { Metadata } from "next";
import Link from "next/link";
import { LoginForm } from "@/components/auth/login-form";
import { Wordmark } from "@/components/ui/wordmark";
import { safeNext } from "@/lib/auth/next";
import { enabledOAuthProviders } from "@/lib/auth/providers";
import { fill, messages } from "@/lib/messages";

const t = messages.auth;

export const metadata: Metadata = { title: t.title };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function LoginPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const next = safeNext(typeof params.next === "string" ? params.next : null);
  const initialError = params.error === "callback" ? t.errors.callback : null;
  const [legalBefore, legalRest] = t.legal.split("{terms}");
  const [legalMiddle, legalAfter] = (legalRest ?? "").split("{privacy}");

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-105 flex-col px-4 py-6">
      <Wordmark href="/" />
      <section className="flex flex-1 flex-col justify-center py-12">
        <h1 className="text-36">{t.title}</h1>
        <p className="mt-3 text-16 text-muted">{t.lede}</p>
        <LoginForm next={next} providers={enabledOAuthProviders()} initialError={initialError} />
        <p className="mt-8 text-12 text-muted">
          {fill(t.age, { app: messages.app.name })} {legalBefore}
          <Link href="/terms" className="underline underline-offset-2 hover:text-ink">
            {t.terms}
          </Link>
          {legalMiddle}
          <Link href="/privacy" className="underline underline-offset-2 hover:text-ink">
            {t.privacy}
          </Link>
          {legalAfter}
        </p>
      </section>
    </main>
  );
}
