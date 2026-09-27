"use client";

import { ArrowRight, ShieldCheck } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { fill, messages } from "@/lib/messages";
import { isObserver } from "@/lib/season/roles";
import { useSeason } from "@/lib/season/store";
import type { ShareLink } from "@/lib/share/links";
import Link, { usePreviewMode } from "@/lib/workspace-navigation";

const l = messages.share.links;

/**
 * On a teacher's or a mentor's Today: links the team has asked to share, waiting for an adult to
 * approve them. Nobody else can, so they are asked where they look first.
 */
export function ShareApprovals() {
  const season = useSeason((state) => state.season);
  const preview = usePreviewMode();
  const adult = isObserver(season.members.find((member) => member.id === season.me)?.role);
  const [waiting, setWaiting] = useState(0);
  useEffect(() => {
    if (!adult || preview) return;
    let live = true;
    fetch(`/api/shares?team=${encodeURIComponent(season.team.id)}`, { cache: "no-store" })
      .then((response) => (response.ok ? (response.json() as Promise<{ links: ShareLink[] }>) : { links: [] }))
      .then(({ links }) => live && setWaiting(links.filter((link) => !link.approvedAt && !link.revokedAt).length))
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, [adult, preview, season.team.id]);
  if (waiting === 0) return null;
  return (
    <div className="border-warn/40 bg-warn-dim/40 flex flex-wrap items-center gap-3 rounded-xl border px-4 py-3" role="status">
      <ShieldCheck className="text-warn size-4 shrink-0" aria-hidden="true" />
      <span className="min-w-0 flex-1 text-sm font-medium">{waiting === 1 ? l.waitingForOne : fill(l.waitingFor, { count: waiting })}</span>
      <Button size="sm" variant="outline" asChild>
        <Link href="/app/share">
          {messages.nav.share}
          <ArrowRight />
        </Link>
      </Button>
    </div>
  );
}
