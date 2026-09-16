import type { Metadata } from "next";
import Link from "next/link";
import { CreateTeamForm } from "@/components/onboarding/create-team-form";
import { JoinTeamForm } from "@/components/onboarding/join-team-form";
import { buttonClasses } from "@/components/ui/button";
import { Wordmark } from "@/components/ui/wordmark";
import { messages } from "@/lib/messages";
import { regionOptions } from "@/lib/regions";
import { defaultSeasonLabel } from "@/lib/season";
import { requireUser } from "@/lib/supabase/server";
import { getActiveTeam } from "@/lib/team";

const t = messages.onboarding;

export const metadata: Metadata = { title: t.title };

export default async function OnboardingPage() {
  const user = await requireUser("/onboarding");
  const active = await getActiveTeam(user.id);
  const regions = regionOptions();

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-270 flex-col px-4 py-6 lg:px-5">
      <div className="flex items-center justify-between">
        <Wordmark href={active ? "/app/today" : "/"} />
        {active ? (
          <Link href="/app/today" className={buttonClasses("ghost", "compact")}>
            {t.backToApp}
          </Link>
        ) : null}
      </div>
      <section className="py-12">
        <h1 className="text-36 lg:text-48">{t.title}</h1>
        <p className="mt-3 max-w-[60ch] text-16 text-muted">{t.lede}</p>
        <div className="mt-8 grid gap-px border border-line bg-line lg:grid-cols-2">
          <section aria-labelledby="join-title" className="bg-bg p-5">
            <h2 id="join-title" className="text-22">
              {t.join.title}
            </h2>
            <JoinTeamForm />
          </section>
          <section aria-labelledby="create-title" className="bg-bg p-5">
            <h2 id="create-title" className="text-22">
              {t.create.title}
            </h2>
            <CreateTeamForm regions={regions} defaultSeason={defaultSeasonLabel(new Date())} />
          </section>
        </div>
      </section>
    </main>
  );
}
