import type { Metadata } from "next";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { messages } from "@/lib/messages";
import { getUser } from "@/lib/supabase/server";

const t = messages.screens.settings;

export const metadata: Metadata = { title: t.title };

// TODO(T11): profile, exam blackouts, quiet hours, notification toggles, delete account (SPEC §4.9).
export default async function SettingsPage() {
  const user = await getUser();
  return (
    <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
      <h1 className="font-display text-3xl md:text-4xl">{t.title}</h1>
      <Card className="max-w-md">
        <CardHeader>
          <CardTitle>{messages.settings.account}</CardTitle>
          <CardDescription>
            {messages.settings.signedInAs} <span className="num text-foreground">{user?.email}</span>
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground text-sm">{t.empty}</p>
        </CardContent>
        <CardFooter>
          <form action="/auth/signout" method="post">
            <Button type="submit" variant="outline">
              {messages.auth.signOut}
            </Button>
          </form>
        </CardFooter>
      </Card>
    </div>
  );
}
