"use client";

import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { fill, messages } from "@/lib/messages";
import { memberForRole } from "@/lib/season/plan";
import type { RoleKey } from "@/lib/season/playbook";
import { useSeason } from "@/lib/season/store";
import { useUi } from "@/lib/season/ui-store";

const t = messages.screens.race;

/**
 * Puts a change on the plan as a task for whoever does that kind of work, in the testing
 * milestone, and once it is there says so instead of offering it twice.
 */
export function PlanIt({ title, role }: { title: string; role: RoleKey }) {
  const season = useSeason((state) => state.season);
  const addTask = useSeason((state) => state.addTask);
  const open = useUi((state) => state.open);
  const existing = season.tasks.find((task) => task.title === title && task.status !== "done");
  if (existing) {
    return (
      <button type="button" onClick={() => open({ kind: "task", id: existing.id })} className="text-muted-foreground hover:text-foreground shrink-0 rounded-md px-1 text-xs underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring/50 outline-none">
        {fill(t.inPlan, { key: existing.key })}
      </button>
    );
  }
  // Speed work belongs to testing; a season without that phase puts it on its last milestone.
  const milestone = season.milestones.find((entry) => entry.phase === "test") ?? season.milestones[season.milestones.length - 1];
  if (!milestone) return null;
  return (
    <Button
      size="xs"
      variant="outline"
      className="shrink-0"
      onClick={() => {
        const task = addTask({ title, milestoneId: milestone.id, assigneeId: memberForRole(season, role)?.id ?? null, estimateMin: 120, dueInDays: 7, priority: 3 });
        toast.success(fill(t.planned, { key: task.key }));
      }}
    >
      {t.plan}
    </Button>
  );
}
