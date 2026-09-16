import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { AppShell } from "@/components/shell/app-shell";
import { requireUser } from "@/lib/supabase/server";
import { getActiveTeam } from "@/lib/team";

/** The product. Middleware sends signed-out visitors to /login; users without a team go to onboarding. */
export default async function AppLayout({ children }: { children: ReactNode }) {
  const user = await requireUser();
  const active = await getActiveTeam(user.id);
  if (!active) redirect("/onboarding");

  return (
    <AppShell
      team={{ id: active.team.id, name: active.team.name, role: active.role }}
      teams={active.memberships.map(({ team }) => ({ id: team.id, name: team.name }))}
    >
      {children}
    </AppShell>
  );
}
