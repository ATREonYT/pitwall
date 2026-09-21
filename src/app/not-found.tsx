import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Wordmark } from "@/components/ui/wordmark";
import { messages } from "@/lib/messages";

const t = messages.notFound;

export const metadata: Metadata = { title: t.title };

/** The dead end, with two ways out. */
export default function NotFound() {
  return (
    <main className="bg-background flex min-h-svh flex-col items-center justify-center gap-6 p-6 text-center">
      <Wordmark href="/" />
      <div className="flex max-w-md flex-col gap-2">
        <p className="num text-muted-foreground text-xs">404</p>
        <h1 className="page-title">{t.title}</h1>
        <p className="text-muted-foreground text-sm">{t.body}</p>
      </div>
      <div className="flex flex-wrap justify-center gap-2">
        <Button asChild size="sm">
          <Link href="/">{t.home}</Link>
        </Button>
        <Button asChild size="sm" variant="outline">
          <Link href="/preview/today">{t.workspace}</Link>
        </Button>
      </div>
    </main>
  );
}
