import type { Metadata } from "next";
import Link from "next/link";
import { LoginForm } from "@/components/auth/login-form";
import { FieldDescription } from "@/components/ui/field";
import { Wordmark } from "@/components/ui/wordmark";
import { safeNext } from "@/lib/auth/next";
import { enabledOAuthProviders } from "@/lib/auth/providers";
import { messages } from "@/lib/messages";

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
    <div className="bg-background flex min-h-svh flex-col items-center justify-center gap-6 p-6 md:p-10">
      <div className="flex w-full max-w-sm flex-col gap-6">
        <Wordmark href="/" className="self-center" />
        <h1 className="sr-only">{t.title}</h1>
        <LoginForm next={next} providers={enabledOAuthProviders()} initialError={initialError} />
        <FieldDescription className="px-6 text-center">
          {legalBefore}
          <Link href="/terms" prefetch={false}>{t.terms}</Link>
          {legalMiddle}
          <Link href="/privacy" prefetch={false}>{t.privacy}</Link>
          {legalAfter}
        </FieldDescription>
      </div>
    </div>
  );
}
