"use client";

import { useEffect, type ReactNode } from "react";
import { CloudOff, Eye, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { messages } from "@/lib/messages";
import { startSync, stopSync, useSync } from "@/lib/season/sync";
import { cn } from "@/lib/utils";

const s = messages.workspace.sync;

/**
 * The real workspace: nothing renders until the team's own season has arrived, so a team never
 * sees the sample team's work in place of its own, not even for a moment.
 */
export function WorkspaceGate({ teamId, children }: { teamId: string; children: ReactNode }) {
  const status = useSync((state) => state.status);
  const loaded = useSync((state) => state.teamId);

  useEffect(() => {
    void startSync(teamId);
    return () => stopSync();
  }, [teamId]);

  if (loaded !== teamId || status === "idle" || status === "loading") {
    return (
      <div className="text-muted-foreground flex flex-1 items-center justify-center gap-2 px-4 py-24 text-sm" role="status" aria-live="polite">
        <Loader2 className="size-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
        {s.loading}
      </div>
    );
  }
  if (status === "error") {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-3 px-4 py-24 text-center" role="alert">
        <p className="text-sm">{s.error}</p>
        <Button size="sm" variant="outline" onClick={() => void startSync(teamId)}>
          {s.retry}
        </Button>
      </div>
    );
  }
  return <>{children}</>;
}

/** Whether the team's work is saved, in the bar over every screen. Quiet when all is well. */
export function SyncStatus({ className }: { className?: string }) {
  const status = useSync((state) => state.status);
  if (status === "idle" || status === "loading" || status === "error") return null;
  const label = status === "saving" ? s.saving : status === "offline" ? s.offlineShort : status === "readonly" ? s.readonlyShort : s.saved;
  const title = status === "offline" ? s.offline : status === "readonly" ? s.readonly : undefined;
  return (
    <span className={cn("sync-status flex items-center gap-1.5 text-[11px]", status === "offline" ? "text-warn" : "text-muted-foreground", className)} title={title} role="status" aria-live="polite">
      {status === "offline" ? <CloudOff className="size-3.5" aria-hidden="true" /> : status === "readonly" ? <Eye className="size-3.5" aria-hidden="true" /> : <span className={cn("size-1.5 rounded-full", status === "saving" ? "bg-muted-foreground/60" : "bg-ok")} aria-hidden="true" />}
      {label}
    </span>
  );
}
