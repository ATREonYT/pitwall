"use client";

import { ChevronsUpDown, Plus } from "lucide-react";
import Link from "@/lib/workspace-navigation";
import { useRouter } from "@/lib/workspace-navigation";
import { useTransition } from "react";
import { switchTeamAction } from "@/app/(app)/app/actions";
import { TeamMark } from "@/components/workspace/team-mark";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem, useSidebar } from "@/components/ui/sidebar";
import type { MemberRole } from "@/lib/db/schema";
import { messages } from "@/lib/messages";
import { useIdentity } from "@/lib/team/identity";

export interface TeamSummary {
  id: string;
  name: string;
}

export interface TeamSwitcherProps {
  team: TeamSummary & { role: MemberRole };
  teams: TeamSummary[];
}

/** Active team in the sidebar header; the dropdown lists the user's other teams (SPEC §2). */
export function TeamSwitcher({ team, teams }: TeamSwitcherProps) {
  const t = messages.topbar;
  const name = useIdentity((state) => state.name);
  const prefix = (name ?? team.name)
    .split(/\s+/)
    .map((word) => word[0] ?? "")
    .join("")
    .slice(0, 2)
    .toUpperCase();
  const { isMobile } = useSidebar();
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function choose(id: string) {
    if (id === team.id) return;
    startTransition(async () => {
      await switchTeamAction(id);
      router.refresh();
    });
  }

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <SidebarMenuButton
              size="lg"
              disabled={pending}
              aria-label={t.switch}
              className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
            >
              <TeamMark prefix={prefix} className="size-8 text-[0.6875rem]" />
              <div className="grid flex-1 text-left text-sm leading-tight">
                <span data-testid="active-team" className="truncate font-medium">
                  {name ?? team.name}
                </span>
                <span className="truncate text-xs">{t.roles[team.role]}</span>
              </div>
              <ChevronsUpDown className="ml-auto" />
            </SidebarMenuButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            className="w-(--radix-dropdown-menu-trigger-width) min-w-56 rounded-lg"
            align="start"
            side={isMobile ? "bottom" : "right"}
            sideOffset={4}
          >
            <DropdownMenuLabel className="text-muted-foreground text-xs">{t.teams}</DropdownMenuLabel>
            {teams.map((option) => (
              <DropdownMenuItem key={option.id} onClick={() => choose(option.id)} className="gap-2 p-2">
                <TeamMark prefix={prefix} className="size-6 text-[0.5625rem]" rounded="rounded-md" />
                {option.id === team.id ? (name ?? option.name) : option.name}
              </DropdownMenuItem>
            ))}
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild className="gap-2 p-2">
              <Link href="/onboarding">
                <div className="flex size-6 items-center justify-center rounded-md border bg-transparent">
                  <Plus className="size-4" />
                </div>
                <div className="text-muted-foreground font-medium">{t.addTeam}</div>
              </Link>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
