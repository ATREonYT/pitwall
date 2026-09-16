import type { Metadata } from "next";
import Link from "next/link";
import { CreateTeamForm } from "@/components/onboarding/create-team-form";
import { JoinTeamForm } from "@/components/onboarding/join-team-form";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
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
    <div className="bg-background flex min-h-svh flex-col items-center gap-10 p-6 md:p-10">
      <div className="flex w-full max-w-4xl items-center justify-between">
        <Wordmark href={active ? "/app/today" : "/"} />
        {active ? (
          <Button variant="outline" size="sm" asChild>
            <Link href="/app/today">{t.backToApp}</Link>
          </Button>
        ) : null}
      </div>
      <div className="flex w-full max-w-4xl flex-col gap-8">
        <div className="flex flex-col gap-3">
          <h1 className="font-display text-4xl md:text-5xl">{t.title}</h1>
          <p className="text-muted-foreground max-w-[60ch]">{t.lede}</p>
        </div>
        <div className="grid gap-6 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="font-display text-2xl">{t.join.title}</CardTitle>
              <CardDescription>{t.join.description}</CardDescription>
            </CardHeader>
            <CardContent>
              <JoinTeamForm />
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="font-display text-2xl">{t.create.title}</CardTitle>
              <CardDescription>{t.create.description}</CardDescription>
            </CardHeader>
            <CardContent>
              <CreateTeamForm regions={regions} defaultSeason={defaultSeasonLabel(new Date())} />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
