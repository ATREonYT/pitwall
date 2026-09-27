"use client";

import { useRouter } from "@/lib/workspace-navigation";
import { useSeason } from "@/lib/season/store";
import type { Id, LinkRef } from "@/lib/season/types";
import { useUi } from "@/lib/season/ui-store";

/**
 * Opens whatever a link points at, where it lives: a task, a part or a run in its drawer, a car
 * version on its page, or on the car itself when the comment that led here is pinned to it.
 */
export function useOpenLink() {
  const open = useUi((state) => state.open);
  const router = useRouter();
  return (link: LinkRef, options: { pinned?: boolean; commentId?: Id } = {}) => {
    switch (link.type) {
      case "task":
        return open({ kind: "task", id: link.id });
      case "part":
        return open({ kind: "part", id: link.id });
      case "run":
        // A run down the track has a drawer; a machining run lives in the workshop.
        return useSeason.getState().season.trackRuns.some((run) => run.id === link.id) ? open({ kind: "run", id: link.id }) : router.push("/app/car?tab=workshop");
      case "milestone":
        return open({ kind: "milestone", id: link.id });
      case "sponsor":
        return open({ kind: "sponsor", id: link.id });
      case "checkin":
        return open({ kind: "checkin" });
      case "version":
        return router.push(options.pinned ? `/app/car?tab=viewer&version=${link.id}${options.commentId ? `&comment=${options.commentId}` : ""}` : `/app/car/v/${link.id}`);
    }
  };
}
