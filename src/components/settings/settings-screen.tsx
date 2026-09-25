"use client";

import { CalendarOff, Plus } from "lucide-react";
import Link from "@/lib/workspace-navigation";
import type React from "react";
import { useEffect, useState } from "react";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { QuickDialog } from "@/components/workspace/quick-dialog";
import { shortDate } from "@/lib/season/derive";
import { useSeason } from "@/lib/season/store";
import { Switch } from "@/components/ui/switch";
import { PageHeader } from "@/components/workspace/page-header";
import { Row, Section, SplitScreen } from "@/components/workspace/row";
import { TeamLookButton } from "@/components/workspace/team-look-button";
import { Pill } from "@/components/workspace/status";
import { fill, messages } from "@/lib/messages";
import { exampleSettings } from "@/lib/season/example";
import { composeDigest, digestText } from "@/lib/season/digest";
import { usePrefs } from "@/lib/season/prefs";
import { LeaveTeamButton, useDeleteAccount } from "@/components/team/team-admin";

const t = messages.screens.settings;
const w = messages.workspace;
const d = exampleSettings();

/** Settings (SPEC §4.9): who you are, when you cannot work, when we may interrupt you. */
export function SettingsScreen({ email, signOut }: { email?: string; signOut?: React.ReactNode }) {
  const season = useSeason((state) => state.season);
  const updateProfile = useSeason((state) => state.updateProfile);
  const addBlackout = useSeason((state) => state.addBlackout);
  const removeBlackout = useSeason((state) => state.removeBlackout);
  const me = season.members.find((member) => member.id === season.me);
  const prefs = usePrefs();
  const deletion = useDeleteAccount();
  const hydratePrefs = usePrefs((state) => state.hydrate);
  useEffect(() => {
    if (!prefs.ready) hydratePrefs();
  }, [prefs.ready, hydratePrefs]);
  const [name, setName] = useState(me?.name ?? d.name);
  const dirty = name.trim() !== "" && name.trim() !== (me?.name ?? d.name);
  return (
    <div className="flex flex-col">
      <PageHeader
        title={t.title}
        subtitle={t.blurb}
        example
        actions={
          <Button size="sm" disabled={!dirty} onClick={() => { updateProfile({ name: name.trim() }); toast.success(t.saved); }}>
            {t.save}
          </Button>
        }
      />
      <SplitScreen
        main={
          <>
        <Section label={t.profile}>
          <Field label={t.displayName} hint={t.profileNote} htmlFor="settings-name">
            <input id="settings-name" value={name} onChange={(event) => setName(event.target.value)} className="focus-visible:border-brand border-border/60 h-9 w-56 rounded-lg border bg-transparent px-2.5 text-sm outline-none" />
          </Field>
          <Field label={t.email}>
            <a href={`mailto:${email ?? d.email}`} className="text-muted-foreground hover:text-foreground text-sm">{email ?? d.email}</a>
          </Field>
        </Section>

        <Section
          label={t.blackouts}
          count={season.blackouts.length}
          action={
            <QuickDialog
              trigger={
            <Button variant="ghost" size="xs">
              <Plus />
              {t.addBlackout}
            </Button>
              }
              title={t.blackoutDialog.title}
              description={t.blackoutDialog.body}
              fields={[
                { key: "from", label: t.blackoutDialog.from, type: "date", required: true },
                { key: "to", label: t.blackoutDialog.to, type: "date", required: true },
                { key: "reason", label: t.blackoutDialog.reason, placeholder: t.blackoutDialog.reasonPlaceholder, required: true },
              ]}
              submit={t.blackoutDialog.submit}
              onSubmit={(values) => {
                const from = new Date(`${values.from}T00:00:00Z`);
                const to = new Date(`${values.to}T00:00:00Z`);
                if (to.getTime() < from.getTime()) return t.blackoutDialog.order;
                addBlackout({ from: shortDate(from), to: shortDate(to), reason: values.reason!.trim() });
              }}
              success={(values) => fill(t.blackoutDialog.added, { reason: values.reason!.trim() })}
            />          }
        >
          {season.blackouts.map((blackout) => (
            <Row
              key={blackout.id}
              leading={<CalendarOff className="text-muted-foreground size-4" aria-hidden="true" />}
              title={blackout.reason}
              trailing={
                <span className="flex items-center gap-1">
                  <Pill>
                    {blackout.from} to {blackout.to}
                  </Pill>
                  <Button variant="ghost" size="xs" aria-label={t.blackoutDialog.remove} onClick={() => removeBlackout(blackout.id)}>
                    <Trash2 />
                  </Button>
                </span>
              }
            />
          ))}
          <p className="text-muted-foreground px-3 py-2 text-xs">{t.blackoutNote}</p>
        </Section>

        <Section label={t.quietHours}>
          <Field label={t.from} hint={t.quietNote} htmlFor="settings-quiet-from">
            <div className="flex items-center gap-2" key={prefs.ready ? "ready" : "loading"}>
              <input
                id="settings-quiet-from"
                type="time"
                defaultValue={prefs.quiet.from}
                onBlur={(event) => {
                  if (event.target.value === prefs.quiet.from) return;
                  prefs.setQuiet({ from: event.target.value, to: prefs.quiet.to });
                  toast.success(t.quietSaved);
                }}
                className="num focus-visible:border-brand border-border/60 h-9 rounded-lg border bg-transparent px-2.5 text-sm outline-none"
              />
              <span className="text-muted-foreground text-sm">{t.to.toLowerCase()}</span>
              <input
                aria-label={t.to}
                type="time"
                defaultValue={prefs.quiet.to}
                onBlur={(event) => {
                  if (event.target.value === prefs.quiet.to) return;
                  prefs.setQuiet({ from: prefs.quiet.from, to: event.target.value });
                  toast.success(t.quietSaved);
                }}
                className="num focus-visible:border-brand border-border/60 h-9 rounded-lg border bg-transparent px-2.5 text-sm outline-none"
              />
            </div>
          </Field>
        </Section>

        <Section label={t.notifications}>
          {(["mentions", "digest", "warnings"] as const).map((key) => (
            <Field key={key} label={t.notify[key]} hint={t.notifyNote[key]} htmlFor={`settings-notify-${key}`}>
              <Switch
                id={`settings-notify-${key}`}
                checked={prefs.notify[key]}
                onCheckedChange={(on) => {
                  prefs.setNotify(key, on);
                  toast.success(t.prefSaved);
                }}
              />
            </Field>
          ))}
          <div className="px-3 py-2">
            <DigestPreview />
          </div>
        </Section>

        <Section label={t.keyboard}>
          <Field label={t.shortcuts} hint={t.shortcutsNote} htmlFor="settings-shortcuts">
            <Switch
              id="settings-shortcuts"
              checked={prefs.shortcuts}
              onCheckedChange={(on) => {
                prefs.setShortcuts(on);
                toast.success(t.prefSaved);
              }}
            />
          </Field>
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
          {email ? (
            <div className="px-3 py-2">
              <LeaveTeamButton />
            </div>
          ) : null}
          <div className="border-danger/25 bg-danger-dim/40 m-1 flex items-center gap-3 rounded-lg border px-3 py-2.5">
            <div className="min-w-0 flex-1">
              <div className="text-danger text-[0.8125rem] font-medium">{t.danger}</div>
              <div className="text-muted-foreground text-xs">{t.dangerNote}</div>
            </div>
            <Dialog>
              <DialogTrigger asChild>
                <Button variant="outline" size="sm" className="border-danger/40 text-danger hover:bg-danger/10">
                  {t.danger}
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-md">
                <DialogHeader>
                  <DialogTitle>{t.deleteDialog.title}</DialogTitle>
                  <DialogDescription>{t.deleteDialog.body}</DialogDescription>
                </DialogHeader>
                <DialogFooter>
                  <DialogClose asChild>
                    <Button variant="ghost" size="sm">{messages.workspace.quick.cancel}</Button>
                  </DialogClose>
                  {email ? (
                    <Button variant="outline" size="sm" className="border-danger/40 text-danger hover:bg-danger/10" disabled={deletion.pending} onClick={deletion.run}>
                      {t.deleteDialog.confirm}
                    </Button>
                  ) : (
                    <DialogClose asChild>
                      {/* The sample workspace has no account to delete, and says so. */}
                      <Button variant="outline" size="sm" className="border-danger/40 text-danger hover:bg-danger/10" onClick={() => toast.warning(t.deleteDialog.sample)}>
                        {t.deleteDialog.confirm}
                      </Button>
                    </DialogClose>
                  )}
                </DialogFooter>
              </DialogContent>
            </Dialog>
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


/** This week's email, as the person would get it, before email is switched on for the workspace. */
function DigestPreview() {
  const season = useSeason((state) => state.season);
  const [open, setOpen] = useState(false);
  const digest = open ? composeDigest(season, season.me) : null;
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="xs" variant="outline">
          {t.preview}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{t.previewTitle}</DialogTitle>
          <DialogDescription>{t.previewNote}</DialogDescription>
        </DialogHeader>
        {digest ? (
          <div className="border-border/60 flex flex-col gap-3 rounded-lg border px-4 py-3 text-sm">
            <p className="font-medium">{digest.subject}</p>
            <pre className="text-foreground/85 font-sans text-[0.8125rem] leading-relaxed whitespace-pre-wrap">{digestText(digest)}</pre>
          </div>
        ) : null}
        <DialogFooter>
          <DialogClose asChild>
            <Button size="sm" variant="ghost">
              {w.close}
            </Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
