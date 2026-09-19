"use client";

import { useIdentity } from "@/lib/team/identity";
import { cn } from "@/lib/utils";

/**
 * The team's logo where it has uploaded one, its prefix as a monogram where it has not. The same
 * mark in the sidebar, on the team page and beside the workspace name, so a team recognises its
 * own workspace at a glance.
 */
export function TeamMark({ prefix, className, rounded = "rounded-lg" }: { prefix: string; className?: string; rounded?: string }) {
  const logo = useIdentity((state) => state.logo);
  if (logo) {
    return (
      <span className={cn("bg-panel-raised border-border/50 flex shrink-0 items-center justify-center overflow-hidden border", rounded, className)}>
        {/* A data URI the team uploaded in this browser; next/image would only add a proxy hop. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={logo} alt="" className="size-full object-contain" />
      </span>
    );
  }
  return (
    <span className={cn("bg-brand text-primary-foreground num flex shrink-0 items-center justify-center font-semibold tracking-[0.02em]", rounded, className)} aria-hidden="true">
      {prefix}
    </span>
  );
}
