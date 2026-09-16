import { Chip } from "@/components/ui/chip";
import { Wordmark } from "@/components/ui/wordmark";
import { messages } from "@/lib/messages";

export function TopBar() {
  const t = messages.topbar;
  return (
    <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-line bg-bg-2/85 px-4 backdrop-blur-sm lg:justify-end lg:px-5">
      <Wordmark className="lg:hidden" />
      {/* TODO(T2): the team switcher (SPEC §2) replaces this chip once teams exist. */}
      <p className="flex items-center gap-2">
        <span className="label-mono hidden text-muted sm:inline">{t.teamSwitcher}</span>
        <Chip tone="neutral">{t.noTeam}</Chip>
      </p>
    </header>
  );
}
