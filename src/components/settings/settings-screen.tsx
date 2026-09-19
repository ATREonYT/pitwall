import { CalendarOff, Plus } from "lucide-react";
import Link from "@/lib/workspace-navigation";
import type React from "react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { PageHeader } from "@/components/workspace/page-header";
import { Row, Section, SplitScreen } from "@/components/workspace/row";
import { TeamLookButton } from "@/components/workspace/team-look-button";
import { Pill } from "@/components/workspace/status";
import { messages } from "@/lib/messages";
import { exampleSettings } from "@/lib/season/example";

const t = messages.screens.settings;
const w = messages.workspace;
const d = exampleSettings();

/** Settings (SPEC §4.9): who you are, when you cannot work, when we may interrupt you. */
export function SettingsScreen({ email, signOut }: { email?: string; signOut?: React.ReactNode }) {
  return (
    <div className="flex flex-col">
      <PageHeader title={t.title} subtitle={t.blurb} example actions={<Button size="sm">{t.save}</Button>} />
      <SplitScreen
        main={
          <>
        <Section label={t.profile}>
          <Field label={t.displayName} hint={t.profileNote} htmlFor="settings-name">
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
            <Row
              key={blackout.id}
              leading={<CalendarOff className="text-muted-foreground size-4" aria-hidden="true" />}
              title={blackout.reason}
              trailing={
                <Pill>
                  {blackout.from} to {blackout.to}
                </Pill>
              }
            />
          ))}
          <p className="text-muted-foreground px-3 py-2 text-xs">{t.blackoutNote}</p>
        </Section>

        <Section label={t.quietHours}>
          <Field label={t.from} hint={t.quietNote} htmlFor="settings-quiet-from">
            <div className="flex items-center gap-2">
              <input id="settings-quiet-from" type="time" defaultValue={d.quiet.from} className="num focus-visible:border-brand border-border/60 h-9 rounded-lg border bg-transparent px-2.5 text-sm outline-none" />
              <span className="text-muted-foreground text-sm">{t.to.toLowerCase()}</span>
              <input aria-label={t.to} type="time" defaultValue={d.quiet.to} className="num focus-visible:border-brand border-border/60 h-9 rounded-lg border bg-transparent px-2.5 text-sm outline-none" />
            </div>
          </Field>
        </Section>

        <Section label={t.notifications}>
          {(["mentions", "digest", "warnings"] as const).map((key) => (
            <Field key={key} label={t.notify[key]} hint={t.notifyNote[key]} htmlFor={`settings-notify-${key}`}>
              <Switch id={`settings-notify-${key}`} defaultChecked={d.notify[key]} />
            </Field>
          ))}
        </Section>

          </>
        }
        rail={
          <>
        <Section label={w.identity.button}>
          <TeamLookButton />
        </Section>

        <Section label={t.account}>
          <Row title={t.privacy} meta={t.accountNote} trailing={<Link href="/privacy" prefetch={false} className="text-brand-foreground text-xs">{t.privacy}</Link>} />
          {signOut ? <div className="px-3 py-2">{signOut}</div> : null}
          <div className="border-danger/25 bg-danger-dim/40 m-1 flex items-center gap-3 rounded-lg border px-3 py-2.5">
            <div className="min-w-0 flex-1">
              <div className="text-danger text-[0.8125rem] font-medium">{t.danger}</div>
              <div className="text-muted-foreground text-xs">{t.dangerNote}</div>
            </div>
            <Button variant="outline" size="sm" className="border-danger/40 text-danger hover:bg-danger/10">
              {t.danger}
            </Button>
          </div>
        </Section>
          </>
        }
      />
    </div>
  );
}

function Field({ label, hint, htmlFor, children }: { label: string; hint?: string; htmlFor?: string; children: React.ReactNode }) {
  return (
    <div className="settings-field flex min-h-12 items-center gap-4 px-3 py-2.5">
      <div className="min-w-0 flex-1">
        <label htmlFor={htmlFor} className="row-title">
          {label}
        </label>
        {hint ? <p className="text-muted-foreground text-xs">{hint}</p> : null}
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

