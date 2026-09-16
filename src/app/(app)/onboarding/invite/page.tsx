import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { InviteCodeCard } from "@/components/onboarding/invite-code-card";
import { buttonClasses } from "@/components/ui/button";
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
    <main className="mx-auto flex min-h-dvh w-full max-w-270 flex-col px-4 py-6 lg:px-5">
      <Wordmark href="/app/today" />
      <section className="max-w-[60ch] py-12">
        <p className="label-mono text-muted">{active.team.name}</p>
        <h1 className="mt-2 text-36 lg:text-48">{t.title}</h1>
        <p className="mt-3 text-16 text-muted">{t.lede}</p>
        <InviteCodeCard code={active.team.inviteCode} teamName={active.team.name} />
        <div className="mt-8">
          <Link href="/app/today" className={buttonClasses("primary")}>
            {t.continue}
          </Link>
        </div>
      </section>
    </main>
  );
}
