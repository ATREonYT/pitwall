"use client";

import { ChevronsUpDown, Plus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { switchTeamAction } from "@/app/(app)/app/actions";
import { Mark } from "@/components/ui/wordmark";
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
              <div className="bg-sidebar-primary text-sidebar-primary-foreground flex aspect-square size-8 items-center justify-center rounded-lg">
                <Mark className="size-4" simple />
              </div>
              <div className="grid flex-1 text-left text-sm leading-tight">
                <span data-testid="active-team" className="truncate font-medium">
                  {team.name}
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
                <div className="flex size-6 items-center justify-center rounded-md border">
                  <Mark className="size-3.5" simple />
                </div>
                {option.name}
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
