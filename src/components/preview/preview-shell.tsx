"use client";
import { AppShell } from "@/components/shell/app-shell";
import { useSeason } from "@/lib/season/store";
import { messages } from "@/lib/messages";
import type { ReactNode } from "react";
export function PreviewShell({children}:{children:ReactNode}){
 const team=useSeason(s=>s.season.team), me=useSeason(s=>s.season.members.find(m=>m.id===s.season.me));
 const summary={id:"preview-team",name:team.name,role:"manager" as const};
 return <AppShell team={summary} teams={[summary]} user={{name:me?.name??messages.refinement.localUser,email:messages.refinement.sampleAccount,avatarUrl:null}}>{children}</AppShell>;
}
