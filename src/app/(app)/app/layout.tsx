import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { AppShell } from "@/components/shell/app-shell";
import { WorkspaceGate } from "@/components/shell/workspace-gate";
import { requireUser } from "@/lib/supabase/server";
import { getActiveTeam } from "@/lib/team";

/** The product. Middleware sends signed-out visitors to /login; users without a team go to onboarding. */
export default async function AppLayout({ children }: { children: ReactNode }) {
  const user = await requireUser();
  const active = await getActiveTeam(user.id);
  if (!active) redirect("/onboarding");

  const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
  const name = [meta.full_name, meta.name].find((value): value is string => typeof value === "string" && value.trim() !== "");

  return (
    <AppShell
      team={{ id: active.team.id, name: active.team.name, role: active.role }}
      teams={active.memberships.map(({ team }) => ({ id: team.id, name: team.name }))}
      user={{ name: name ?? user.email?.split("@")[0] ?? "", email: user.email ?? "", avatarUrl: typeof meta.avatar_url === "string" ? meta.avatar_url : null }}
    >
      <WorkspaceGate teamId={active.team.id}>{children}</WorkspaceGate>
    </AppShell>
  );
}
