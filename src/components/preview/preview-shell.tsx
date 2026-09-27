"use client";
import { useEffect, type ReactNode } from "react";
import { AppShell } from "@/components/shell/app-shell";
import { usePlan } from "@/lib/billing/store";
import { useSearchParams } from "@/lib/workspace-navigation";
import { blankSeason } from "@/lib/season/blank";
import { usePresence } from "@/lib/season/presence";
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
  const params = useSearchParams();
  const plan = params?.get("plan");
  const blank = params?.get("blank") === "1";
  useEffect(() => {
    if (plan === "pro") load({ plan: { key: "pro", status: "active", renews: null, via: "grant" } });
  }, [plan, load]);
  // The sample team is about while you look round: Noa has the car open, Maya the wheels.
  useEffect(() => {
    if (blank) return usePresence.getState().setOthers([]);
    const now = Date.now();
    usePresence.getState().setOthers([
      { memberId: "u-noa", place: "car:v4", at: now },
      { memberId: "u-maya", place: "part:bp-wheels", at: now },
    ]);
  }, [blank]);
  // `?blank=1` opens the workspace a brand-new team starts with, which is how empty states are checked.
  useEffect(() => {
    if (!blank) return;
    const me = { id: "u-new", name: messages.refinement.localUser, email: messages.refinement.sampleAccount, role: "manager" as const, job: "", joinedWeek: 1 };
    useSeason.setState({ season: blankSeason({ team: { id: "preview-blank", name: messages.refinement.blankTeam, className: "development", inviteCode: "ABCDEF", fundraisingTarget: null }, members: [me], me: me.id }), later: [] });
  }, [blank]);
  const summary = { id: "preview-team", name: team.name, role: "manager" as const };
  return (
    <AppShell team={summary} teams={[summary]} user={{ name: me?.name ?? messages.refinement.localUser, email: messages.refinement.sampleAccount, avatarUrl: null }}>
      {children}
    </AppShell>
  );
}
