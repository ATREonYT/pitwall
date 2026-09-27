import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { InviteCodeCard } from "@/components/onboarding/invite-code-card";
import { Button } from "@/components/ui/button";
import { Wordmark } from "@/components/ui/wordmark";
import { messages } from "@/lib/messages";
import { requireUser } from "@/lib/supabase/server";
import { getActiveTeam } from "@/lib/team";

const t = messages.onboarding.invite;

export const metadata: Metadata = { title: t.title };

// TODO(T11): optional teacher email that creates an invites row with role teacher (SPEC §4.1).
export default async function InvitePage() {
  const user = await requireUser("/onboarding/invite");
  const active = await getActiveTeam(user.id);
  if (!active) redirect("/onboarding");

  return (
    <div className="bg-background flex min-h-svh flex-col items-center gap-10 p-6 md:p-10">
      <div className="flex w-full max-w-md items-center justify-between">
        <Wordmark href="/app/today" />
      </div>
      <div className="flex w-full max-w-md flex-col gap-6">
        <div className="flex flex-col gap-2">
          <p className="label-quiet text-muted-foreground">{active.team.name}</p>
          <h1 className="font-display text-4xl">{t.title}</h1>
        </div>
        <InviteCodeCard code={active.team.inviteCode} teamName={active.team.name} />
        <Button size="lg" asChild>
          <Link href="/app/today">{t.continue}</Link>
        </Button>
      </div>
    </div>
  );
}
