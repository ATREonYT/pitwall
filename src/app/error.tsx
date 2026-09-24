"use client";

import Link from "next/link";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Wordmark } from "@/components/ui/wordmark";
import { messages } from "@/lib/messages";

const t = messages.errorPage;

/** A page that failed: said plainly, with a way to try again. Work is saved as it is made, so none is lost. */
export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error.digest ?? error.message);
  }, [error]);
  return (
    <main className="bg-background flex min-h-svh flex-col items-center justify-center gap-6 p-6 text-center">
      <Wordmark href="/" />
      <div className="flex max-w-md flex-col gap-2">
        <h1 className="page-title">{t.title}</h1>
        <p className="text-muted-foreground text-sm text-pretty">{t.body}</p>
      </div>
      <div className="flex flex-wrap justify-center gap-2">
        <Button size="sm" onClick={reset}>
          {t.retry}
        </Button>
        <Button asChild size="sm" variant="outline">
          <Link href="/">{t.home}</Link>
        </Button>
      </div>
    </main>
  );
}
