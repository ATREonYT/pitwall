import { CalendarOff, Plus } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { PageHeader } from "@/components/workspace/page-header";
import { Row, Screen, Section } from "@/components/workspace/row";
import { Pill } from "@/components/workspace/status";
import { messages } from "@/lib/messages";
import { exampleSettings } from "@/lib/season/example";

const t = messages.screens.settings;
const d = exampleSettings();

/** Settings (SPEC §4.9): profile, exam blackouts, quiet hours, notifications, delete account. Example until T11. */
export function SettingsScreen({ email, signOut }: { email?: string; signOut?: React.ReactNode }) {
  return (
    <div className="flex flex-col">
      <PageHeader
        title={t.title}
        example
        actions={
          <Button size="sm">
            {t.save}
          </Button>
        }
      />
      <Screen className="max-w-3xl">
      <Section label={t.profile}>
        <Field label={t.displayName} htmlFor="settings-name">
          <input id="settings-name" defaultValue={d.name} className="focus-visible:border-brand border-border/60 h-9 w-56 rounded-lg border bg-transparent px-2.5 text-sm outline-none" />
        </Field>
        <Field label={t.email}>
          <span className="text-muted-foreground text-sm">{email ?? d.email}</span>
        </Field>
      </Section>
      <Section
        label={t.blackouts}
        count={d.blackouts.length}
        action={
          <Button variant="ghost" size="xs">
            <Plus />
            {t.addBlackout}
          </Button>
        }
      >
        {d.blackouts.map((blackout) => (
          <Row key={blackout.id} leading={<CalendarOff className="text-muted-foreground size-4" aria-hidden="true" />} title={blackout.reason} meta={`${blackout.from} to ${blackout.to}`} />
        ))}
        <p className="text-muted-foreground px-3 py-2 text-xs">{t.blackoutNote}</p>
      </Section>
      <Section label={t.quietHours}>
        <Field label={t.from} htmlFor="settings-quiet-from">
          <input id="settings-quiet-from" type="time" defaultValue={d.quiet.from} className="num focus-visible:border-brand border-border/60 h-9 rounded-lg border bg-transparent px-2.5 text-sm outline-none" />
        </Field>
        <Field label={t.to} htmlFor="settings-quiet-to">
          <input id="settings-quiet-to" type="time" defaultValue={d.quiet.to} className="num focus-visible:border-brand border-border/60 h-9 rounded-lg border bg-transparent px-2.5 text-sm outline-none" />
        </Field>
        <p className="text-muted-foreground px-3 py-2 text-xs">{t.quietNote}</p>
      </Section>
      <Section label={t.notifications}>
        {(["mentions", "digest", "warnings"] as const).map((key) => (
          <Field key={key} label={t.notify[key]} htmlFor={`settings-notify-${key}`}>
            <Switch id={`settings-notify-${key}`} defaultChecked={d.notify[key]} />
          </Field>
        ))}
      </Section>
      <Section label={t.account}>
        <Row title={t.privacy} trailing={<Link href="/privacy" prefetch={false} className="text-brand-foreground text-xs">{t.privacy}</Link>} />
        {signOut ? <div className="px-3 py-2">{signOut}</div> : null}
        <Row title={<span className="text-danger">{t.danger}</span>} meta={t.dangerNote} size="tall" trailing={<Pill tone="danger">{t.danger}</Pill>} />
      </Section>
      </Screen>
    </div>
  );
}

function Field({ label, htmlFor, children }: { label: string; htmlFor?: string; children: React.ReactNode }) {
  return (
    <div className="row-item flex min-h-11 items-center gap-4 px-3 py-2">
      <label htmlFor={htmlFor} className="w-44 shrink-0 text-[13.5px] font-medium">
        {label}
      </label>
      <div className="flex-1">{children}</div>
    </div>
  );
}
