"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { switchTeamAction } from "@/app/(app)/app/actions";
import { Chip } from "@/components/ui/chip";
import { Wordmark } from "@/components/ui/wordmark";
import { messages } from "@/lib/messages";

export interface TeamSummary {
  id: string;
  name: string;
}

export interface TopBarProps {
  team: TeamSummary;
  teams: TeamSummary[];
}

/** Sticky top bar: wordmark on phones, active team on the right (SPEC §2). */
export function TopBar({ team, teams }: TopBarProps) {
  const t = messages.topbar;
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-line bg-bg-2/85 px-4 backdrop-blur-sm lg:justify-end lg:px-5">
      <Wordmark className="lg:hidden" />
      <div className="flex items-center gap-2">
        <span className="label-mono hidden text-muted sm:inline">{t.teamSwitcher}</span>
        {teams.length > 1 ? (
          <>
            <label htmlFor="team-switch" className="sr-only">
              {t.switch}
            </label>
            <select
              id="team-switch"
              value={team.id}
              disabled={pending}
              onChange={(event) => {
                const id = event.target.value;
                startTransition(async () => {
                  await switchTeamAction(id);
                  router.refresh();
                });
              }}
              className="label-mono h-7 max-w-40 truncate rounded-sm border border-line bg-panel px-2 text-ink disabled:opacity-50"
            >
              {teams.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.name}
                </option>
              ))}
            </select>
          </>
        ) : (
          <Chip tone="neutral" data-testid="active-team">
            {team.name}
          </Chip>
        )}
      </div>
    </header>
  );
}
