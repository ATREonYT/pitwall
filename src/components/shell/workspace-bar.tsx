"use client";

import { ChevronRight } from "lucide-react";
import Link, { useSearchParams } from "@/lib/workspace-navigation";
import { messages } from "@/lib/messages";
import { AREAS, activeKey, activeSection, areaOf, RAIL_ITEMS } from "@/lib/nav";
import { cn } from "@/lib/utils";
import { SyncStatus } from "@/components/shell/workspace-gate";
import { PresenceStack } from "@/components/workspace/presence";

/**
 * The slim bar above every screen, the way a page in a shared workspace shows where it sits:
 * team, section, view. In the sample workspace the right-hand side says so and offers the way
 * back to the site.
 */
export function WorkspaceBar({ teamName, pathname, preview, className }: { teamName: string; pathname: string; preview: boolean; className?: string }) {
  const params = useSearchParams();
  const key = activeKey(pathname);
  const area = key ? areaOf(key) : null;
  const tab = params?.get("tab") ?? null;
  // Where you are, in the words of the navigation: the area and its place, or the page and its view.
  const crumbs: { label: string; href?: string }[] = [];
  if (area === "engineering" || area === "enterprise") {
    const section = activeSection(area, pathname, tab);
    crumbs.push({ label: messages.nav.areas[area], href: AREAS.find((entry) => entry.key === area)!.href! });
    if (section) crumbs.push({ label: messages.nav.sections[section.key], href: section.href });
  } else if (key) {
    const item = RAIL_ITEMS.find((entry) => entry.key === key)!;
    crumbs.push({ label: messages.nav[key], href: item.href });
    const screen = (messages.screens as Record<string, { tabs?: Record<string, string> }>)[key];
    // No ?tab= means the first view, which is what every screen opens on.
    const view = tab ?? (screen?.tabs ? Object.keys(screen.tabs)[0] : null);
    if (view && screen?.tabs?.[view]) crumbs.push({ label: screen.tabs[view] });
  }
  return (
    <div className={cn("workspace-bar", className)} data-testid="workspace-bar">
      <nav aria-label={messages.nav.breadcrumb}>
        <ol>
          <li>{teamName}</li>
          {crumbs.map((crumb, index) => {
            const last = index === crumbs.length - 1;
            return (
              <li key={crumb.label} aria-current={last ? "page" : undefined}>
                <ChevronRight aria-hidden="true" />
                {crumb.href && !last ? <Link href={crumb.href}>{crumb.label}</Link> : <span>{crumb.label}</span>}
              </li>
            );
          })}
        </ol>
      </nav>
      <PresenceStack className="ml-auto hidden md:flex" />
      {preview ? null : <SyncStatus className="ml-3" />}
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
