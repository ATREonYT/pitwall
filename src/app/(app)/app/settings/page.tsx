import type { Metadata } from "next";
import { SettingsScreen } from "@/components/settings/settings-screen";
import { Button } from "@/components/ui/button";
import { messages } from "@/lib/messages";
import { getUser } from "@/lib/supabase/server";

const t = messages.screens.settings;

export const metadata: Metadata = { title: t.title };

/** Settings. Example content until T11; sign-out is real. */
export default async function SettingsPage() {
  const user = await getUser();
  return (
    <SettingsScreen
      email={user?.email}
      signOut={
        <form action="/auth/signout" method="post">
          <Button type="submit" variant="outline" size="sm" className="rounded-full">
            {messages.auth.signOut}
          </Button>
        </form>
      }
    />
  );
}
