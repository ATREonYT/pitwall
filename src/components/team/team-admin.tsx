"use client";

import { useState, useTransition } from "react";
import { Check, Copy, GraduationCap, MoreHorizontal, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { deleteAccountAction, inviteTeacherAction, leaveTeamAction, removeMemberAction, rotateCodeAction, setRoleAction, type ActionResult } from "@/app/(app)/app/team-actions";
import { fill, messages } from "@/lib/messages";
import { useSeason } from "@/lib/season/store";
import { pollNow } from "@/lib/season/sync";
import type { Member } from "@/lib/season/types";
import { usePreviewMode, useRouter } from "@/lib/workspace-navigation";

const t = messages.screens.team;
const roles = messages.topbar.roles;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function problem(result: ActionResult<unknown>): string | null {
  return result.ok ? null : t.errors[result.error];
}

/** A new invite code. In the sample it changes on the page; for a real team the server issues it. */
export function RotateCodeButton() {
  const preview = usePreviewMode();
  const season = useSeason((state) => state.season);
  const regenerateCode = useSeason((state) => state.regenerateCode);
  const setInviteCode = useSeason((state) => state.setInviteCode);
  const [pending, start] = useTransition();
  return (
    <Button
      variant="ghost"
      size="sm"
      disabled={pending}
      onClick={() => {
        if (preview) return void toast.success(fill(t.regenerated, { code: regenerateCode() }));
        start(async () => {
          const result = await rotateCodeAction(season.team.id);
          if (!result.ok) return void toast.error(problem(result));
          setInviteCode(result.value);
          toast.success(fill(t.codeRotated, { code: result.value }));
        });
      }}
    >
      <RefreshCw />
      {t.regenerate}
    </Button>
  );
}

/**
 * Invites a teacher by email. A real team gets a link the teacher accepts with that address; it is
 * emailed when email is set up, and shown to copy either way.
 */
export function TeacherInviteButton() {
  const preview = usePreviewMode();
  const season = useSeason((state) => state.season);
  const inviteTeacher = useSeason((state) => state.inviteTeacher);
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState<{ link: string; emailed: boolean; email: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const [pending, start] = useTransition();
  const d = t.teacherDialog;

  function submit(event: React.FormEvent) {
    event.preventDefault();
    const address = email.trim().toLowerCase();
    if (!EMAIL.test(address)) return setError(messages.workspace.quick.invalidEmail);
    if (preview) {
      inviteTeacher(address);
      toast.success(fill(d.sent, { email: address }));
      setOpen(false);
      setEmail("");
      return;
    }
    start(async () => {
      const result = await inviteTeacherAction(season.team.id, address);
      if (!result.ok) return setError(problem(result));
      if (!season.teacherInvites.some((invite) => invite.email === address)) inviteTeacher(address);
      setSent({ ...result.value, email: address });
    });
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) {
          setError(null);
          setSent(null);
          setEmail("");
          setCopied(false);
        }
      }}
    >
      <DialogTrigger asChild>
        <Button size="sm" aria-label={t.teacherInvite}>
          <GraduationCap />
          <span className="hidden sm:inline">{t.teacherInvite}</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        {sent ? (
          <div className="flex flex-col gap-4">
            <DialogHeader>
              <DialogTitle>{fill(t.inviteLink.title, { email: sent.email })}</DialogTitle>
              <DialogDescription>{fill(sent.emailed ? t.inviteLink.emailed : t.inviteLink.manual, { email: sent.email })}</DialogDescription>
            </DialogHeader>
            <div className="border-border/60 flex items-center gap-2 rounded-lg border px-2.5 py-2">
              <code className="num min-w-0 flex-1 truncate text-xs">{sent.link}</code>
              <Button
                size="xs"
                variant="outline"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(sent.link);
                    setCopied(true);
                    toast.success(t.inviteLink.copied);
                  } catch {
                    // The link stays on screen to copy by hand.
                  }
                }}
              >
                {copied ? <Check className="text-ok" /> : <Copy />}
                {t.inviteLink.copy}
              </Button>
            </div>
            <p className="text-muted-foreground text-xs">{t.inviteLink.note}</p>
            <DialogFooter>
              <DialogClose asChild>
                <Button size="sm">{messages.workspace.close}</Button>
              </DialogClose>
            </DialogFooter>
          </div>
        ) : (
          <form onSubmit={submit} className="flex flex-col gap-4">
            <DialogHeader>
              <DialogTitle>{d.title}</DialogTitle>
              <DialogDescription>{d.body}</DialogDescription>
            </DialogHeader>
            <label className="flex flex-col gap-1 text-xs">
              <span className="col-head">{d.email}</span>
              <input
                type="email"
                value={email}
                autoFocus
                onChange={(event) => {
                  setEmail(event.target.value);
                  setError(null);
                }}
                className="border-border/60 focus-visible:border-brand h-9 rounded-lg border bg-transparent px-2.5 text-sm outline-none"
              />
            </label>
            {error ? (
              <p role="alert" className="text-danger text-xs">
                {error}
              </p>
            ) : null}
            <DialogFooter>
              <DialogClose asChild>
                <Button type="button" variant="ghost" size="sm">
                  {messages.workspace.quick.cancel}
                </Button>
              </DialogClose>
              <Button type="submit" size="sm" disabled={pending}>
                {d.submit}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

/** A manager's choices about someone else on the team: their role, or taking them off it. */
export function MemberMenu({ member }: { member: Member }) {
  const preview = usePreviewMode();
  const season = useSeason((state) => state.season);
  const setMemberRole = useSeason((state) => state.setMemberRole);
  const removeMember = useSeason((state) => state.removeMember);
  const [confirm, setConfirm] = useState(false);
  const [pending, start] = useTransition();
  const m = t.manage;
  // A student moves between manager and member; an adult between teacher and mentor, never into the team's work.
  const nextRole: Member["role"] = member.role === "manager" ? "member" : member.role === "member" ? "manager" : member.role === "teacher" ? "mentor" : "teacher";
  const label = { manager: m.makeManager, member: m.makeMember, teacher: m.makeTeacher, mentor: m.makeMentor }[nextRole];

  function changeRole() {
    const done = () => {
      setMemberRole(member.id, nextRole);
      toast.success(fill(m.roleChanged, { name: member.name, role: roles[nextRole].toLowerCase() }));
    };
    if (preview) return done();
    start(async () => {
      const result = await setRoleAction(season.team.id, member.id, nextRole);
      if (!result.ok) return void toast.error(problem(result));
      done();
      pollNow();
    });
  }

  function remove() {
    const done = () => {
      removeMember(member.id);
      setConfirm(false);
      toast.success(fill(m.removed, { name: member.name }));
    };
    if (preview) return done();
    start(async () => {
      const result = await removeMemberAction(season.team.id, member.id);
      if (!result.ok) return void toast.error(problem(result));
      done();
      pollNow();
    });
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="xs" aria-label={fill(m.menu, { name: member.name })} disabled={pending}>
            <MoreHorizontal />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={changeRole}>{label}</DropdownMenuItem>
          <DropdownMenuItem variant="destructive" onSelect={() => setConfirm(true)}>
            {m.remove}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <Dialog open={confirm} onOpenChange={setConfirm}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{fill(m.removeTitle, { name: member.name })}</DialogTitle>
            <DialogDescription>{m.removeBody}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="ghost" size="sm">
                {messages.workspace.quick.cancel}
              </Button>
            </DialogClose>
            <Button variant="outline" size="sm" className="border-danger/40 text-danger hover:bg-danger/10" disabled={pending} onClick={remove}>
              {m.remove}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

/** Leaving the team, for a signed-in person. The last manager is asked to hand the team on first. */
export function LeaveTeamButton() {
  const season = useSeason((state) => state.season);
  const router = useRouter();
  const [pending, start] = useTransition();
  const l = messages.screens.settings.leave;
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          {l.title}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{l.title}</DialogTitle>
          <DialogDescription>{fill(l.body, { team: season.team.name })}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="ghost" size="sm">
              {messages.workspace.quick.cancel}
            </Button>
          </DialogClose>
          <Button
            variant="outline"
            size="sm"
            className="border-danger/40 text-danger hover:bg-danger/10"
            disabled={pending}
            onClick={() =>
              start(async () => {
                const result = await leaveTeamAction(season.team.id);
                if (!result.ok) return void toast.error(problem(result));
                toast.success(fill(l.left, { team: season.team.name }));
                router.push("/app/today");
                router.refresh();
              })
            }
          >
            {l.confirm}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** Deletes the signed-in person's account, after they confirm. */
export function useDeleteAccount() {
  const [pending, start] = useTransition();
  const d = messages.screens.settings.deleteDialog;
  const run = () =>
    start(async () => {
      const result = await deleteAccountAction();
      if (!result.ok) {
        toast.error(result.error === "last-manager" ? fill(d.lastManager, { teams: result.detail ?? "" }) : result.error === "not-configured" ? d.notYet : problem(result));
        return;
      }
      toast.success(d.done);
      window.location.assign("/");
    });
  return { run, pending };
}
