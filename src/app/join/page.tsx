import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Wordmark } from "@/components/ui/wordmark";
import { messages } from "@/lib/messages";

const t = messages.join;

export const metadata: Metadata = { title: t.title, robots: { index: false } };

/** Where an invite link that cannot be used lands, with what to do about it. */
export default async function JoinProblem({ searchParams }: { searchParams: Promise<{ invite?: string }> }) {
  const { invite } = await searchParams;
  const other = invite === "other";
  return (
    <main className="bg-background flex min-h-svh flex-col items-center justify-center gap-6 p-6 text-center">
      <Wordmark href="/" />
      <div className="flex max-w-md flex-col gap-2">
        <h1 className="page-title">{other ? t.otherTitle : t.title}</h1>
        <p className="text-muted-foreground text-sm text-pretty">{other ? t.other : t.invalid}</p>
      </div>
      <div className="flex flex-wrap justify-center gap-2">
        <Button asChild size="sm">
          <Link href={other ? "/login" : "/"}>{other ? t.signIn : t.home}</Link>
        </Button>
      </div>
    </main>
  );
}
