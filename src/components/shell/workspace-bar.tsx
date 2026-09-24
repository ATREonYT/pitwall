"use client";

import { ChevronRight } from "lucide-react";
import Link, { useSearchParams } from "@/lib/workspace-navigation";
import { messages } from "@/lib/messages";
import { activeKey, RAIL_ITEMS } from "@/lib/nav";
import { cn } from "@/lib/utils";
import { SyncStatus } from "@/components/shell/workspace-gate";

/**
 * The slim bar above every screen, the way a page in a shared workspace shows where it sits:
 * team, section, view. In the sample workspace the right-hand side says so and offers the way
 * back to the site.
 */
export function WorkspaceBar({ teamName, pathname, preview, className }: { teamName: string; pathname: string; preview: boolean; className?: string }) {
  const params = useSearchParams();
  const key = activeKey(pathname);
  const item = RAIL_ITEMS.find((entry) => entry.key === key);
  const screen = key ? (messages.screens as Record<string, { title?: string; tabs?: Record<string, string> }>)[key] : undefined;
  // No ?tab= means the first view, which is what every screen opens on.
  const tab = params?.get("tab") ?? (screen?.tabs ? Object.keys(screen.tabs)[0] : null);
  const tabLabel = tab && screen?.tabs ? screen.tabs[tab] : undefined;
  return (
    <div className={cn("workspace-bar", className)} data-testid="workspace-bar">
      <nav aria-label={messages.nav.breadcrumb}>
        <ol>
          <li>{teamName}</li>
          {item ? (
            <li>
              <ChevronRight aria-hidden="true" />
              <Link href={item.href}>{messages.nav[item.key]}</Link>
            </li>
          ) : null}
          {tabLabel ? (
            <li aria-current="page">
              <ChevronRight aria-hidden="true" />
              <span>{tabLabel}</span>
            </li>
          ) : null}
        </ol>
      </nav>
      {preview ? null : <SyncStatus className="ml-auto" />}
      {preview ? (
        <div className="preview-notice">
          <span><i />{messages.refinement.previewNotice}</span>
          <span className="preview-detail">{messages.refinement.previewDetail}</span>
          <Link href="/" className="preview-back">{messages.refinement.back}</Link>
        </div>
      ) : null}
    </div>
  );
}
