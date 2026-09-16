import type { Metadata } from "next";
import { Button } from "@/components/ui/button";
import { PanelHeader } from "@/components/ui/panel-header";
import { messages } from "@/lib/messages";
import { getUser } from "@/lib/supabase/server";

const t = messages.screens.settings;

export const metadata: Metadata = { title: t.title };

// TODO(T11): profile, exam blackouts, quiet hours, notification toggles, delete account (SPEC §4.9).
export default async function SettingsPage() {
  const user = await getUser();
  return (
    <>
      <PanelHeader label={t.title} />
      <section className="px-4 py-6 lg:px-5 lg:py-8">
        <h1 className="text-28 lg:text-36">{t.title}</h1>
        <p className="mt-3 max-w-[65ch] text-16 text-muted">{t.empty}</p>
        <div className="mt-8 flex flex-col items-start gap-4 border-t border-line pt-6">
          <p className="text-14 text-muted">
            {messages.settings.signedInAs} <span className="num text-ink">{user?.email}</span>
          </p>
          <form action="/auth/signout" method="post">
            <Button type="submit" variant="ghost" size="compact">
              {messages.auth.signOut}
            </Button>
          </form>
        </div>
      </section>
    </>
  );
}
