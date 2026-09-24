"use client";
import { useEffect, type ReactNode } from "react";
import { AppShell } from "@/components/shell/app-shell";
import { usePlan } from "@/lib/billing/store";
import { useSearchParams } from "@/lib/workspace-navigation";
import { useSeason } from "@/lib/season/store";
import { messages } from "@/lib/messages";

/**
 * The sample workspace's shell. The sample team starts on Free, so a visitor meets Pro where a
 * real team would; `?plan=pro` shows it on Pro instead, which is how the site's screenshots are
 * taken. Nothing here is ever charged.
 */
export function PreviewShell({ children }: { children: ReactNode }) {
  const team = useSeason((s) => s.season.team);
  const me = useSeason((s) => s.season.members.find((m) => m.id === s.season.me));
  const load = usePlan((s) => s.load);
  const plan = useSearchParams()?.get("plan");
  useEffect(() => {
    if (plan === "pro") load({ plan: { key: "pro", status: "active", renews: null, via: "grant" } });
  }, [plan, load]);
  const summary = { id: "preview-team", name: team.name, role: "manager" as const };
  return (
    <AppShell team={summary} teams={[summary]} user={{ name: me?.name ?? messages.refinement.localUser, email: messages.refinement.sampleAccount, avatarUrl: null }}>
      {children}
    </AppShell>
  );
}
