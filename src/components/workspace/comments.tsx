"use client";

import { Check, CornerDownRight, MapPin, RotateCcw, SquarePlus, Trash2, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import Link from "@/lib/workspace-navigation";
import { Who } from "@/components/workspace/status";
import { fill, messages } from "@/lib/messages";
import { threadsOn, type Thread } from "@/lib/season/comments";
import { agoLabel } from "@/lib/season/labels";
import { isObserver } from "@/lib/season/roles";
import { useSeason } from "@/lib/season/store";
import type { Comment, Id, LinkRef, Member } from "@/lib/season/types";
import { useUi } from "@/lib/season/ui-store";
import { cn } from "@/lib/utils";

const t = messages.workspace.comments;

/** The number each pinned thread wears on the car, in the order they were started. */
export function pinNumbers(threads: Thread[]): Map<Id, number> {
  const numbers = new Map<Id, number>();
  for (const thread of threads) if (thread.root.pin) numbers.set(thread.root.id, numbers.size + 1);
  return numbers;
}

/** A comment's words, with the people it names picked out. */
function Body({ text, members }: { text: string; members: readonly Member[] }) {
  const parts = useMemo(() => {
    const names = members.flatMap((member) => [member.name, member.name.split(/\s+/)[0] ?? ""]).filter(Boolean).sort((a, b) => b.length - a.length);
    if (names.length === 0) return [text];
    const pattern = new RegExp(`(@(?:${names.map((name) => name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")}))(?![\\w])`, "gi");
    return text.split(pattern);
  }, [text, members]);
  return (
    <p className="text-sm leading-relaxed break-words whitespace-pre-wrap">
      {parts.map((part, index) => (index % 2 === 1 ? <strong key={index} className="font-semibold">{part}</strong> : part))}
    </p>
  );
}

/**
 * A text box that offers the team's names after an @. The list is keyed from the box, so arrows
 * and Enter pick a name without leaving it; Escape closes the list, and Ctrl or Cmd with Enter sends.
 */
function Composer({ label, placeholder, submit, onSubmit, onCancel, autoFocus = false, children }: { label: string; placeholder: string; submit: string; onSubmit: (body: string) => void; onCancel?: () => void; autoFocus?: boolean; children?: ReactNode }) {
  const season = useSeason((state) => state.season);
  const box = useRef<HTMLTextAreaElement>(null);
  const [text, setText] = useState("");
  const [query, setQuery] = useState<{ start: number; value: string } | null>(null);
  const [active, setActive] = useState(0);
  const people = season.members.filter((member) => member.id !== season.me);
  const matches = query ? people.filter((member) => member.name.toLowerCase().startsWith(query.value.toLowerCase()) || member.name.toLowerCase().includes(` ${query.value.toLowerCase()}`)).slice(0, 5) : [];

  const read = (value: string, caret: number) => {
    const before = value.slice(0, caret);
    const at = /(^|\s)@([\w-]{0,24})$/.exec(before);
    setQuery(at ? { start: caret - at[2]!.length - 1, value: at[2]! } : null);
    setActive(0);
  };
  const pick = (member: Member) => {
    if (!query) return;
    const first = member.name.split(/\s+/)[0] ?? member.name;
    const next = `${text.slice(0, query.start)}@${first} ${text.slice(query.start + 1 + query.value.length)}`;
    setText(next);
    setQuery(null);
    const caret = query.start + first.length + 2;
    requestAnimationFrame(() => {
      box.current?.focus();
      box.current?.setSelectionRange(caret, caret);
    });
  };
  const send = () => {
    if (!text.trim()) return;
    onSubmit(text);
    setText("");
    setQuery(null);
  };
  // Asked for after the box is already there too, as when a point is picked on the car.
  useEffect(() => {
    if (autoFocus) box.current?.focus();
  }, [autoFocus]);

  return (
    <form
      className="flex flex-col gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        send();
      }}
    >
      {children}
      <div className="relative">
        <textarea
          ref={box}
          aria-label={label}
          value={text}
          rows={2}
          placeholder={placeholder}
          onChange={(event) => {
            setText(event.target.value);
            read(event.target.value, event.target.selectionStart ?? event.target.value.length);
          }}
          onKeyDown={(event) => {
            if (matches.length > 0 && query) {
              if (event.key === "ArrowDown" || event.key === "ArrowUp") {
                event.preventDefault();
                setActive((current) => (current + (event.key === "ArrowDown" ? 1 : matches.length - 1)) % matches.length);
                return;
              }
              if (event.key === "Enter" || event.key === "Tab") {
                event.preventDefault();
                pick(matches[active]!);
                return;
              }
              if (event.key === "Escape") {
                event.preventDefault();
                setQuery(null);
                return;
              }
            }
            if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
              event.preventDefault();
              send();
            }
          }}
          className="focus-visible:border-foreground/40 block w-full resize-none rounded-lg border bg-transparent px-3 py-2 text-sm leading-relaxed outline-none placeholder:text-muted-foreground/80"
        />
        {query && matches.length > 0 ? (
          <ul role="listbox" aria-label={t.people} className="bg-popover absolute bottom-full left-0 z-20 mb-1 w-56 overflow-hidden rounded-lg border p-1 shadow-md">
            {matches.map((member, index) => (
              <li key={member.id} role="option" aria-selected={index === active}>
                <button type="button" onMouseDown={(event) => event.preventDefault()} onClick={() => pick(member)} className={cn("flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm", index === active ? "bg-accent" : "hover:bg-accent/60")}>
                  <Who name={member.name} />
                  <span className="truncate">{member.name}</span>
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
      <div className="flex items-center gap-2">
        <Button type="submit" size="sm" disabled={!text.trim()}>
          {submit}
        </Button>
        {onCancel ? (
          <Button type="button" size="sm" variant="ghost" onClick={onCancel}>
            {t.cancel}
          </Button>
        ) : null}
      </div>
    </form>
  );
}

/** Turning a comment into work: what it is, who it is for and when, filled in from the comment. */
function MakeTask({ comment, onDone }: { comment: Comment; onDone: () => void }) {
  const season = useSeason((state) => state.season);
  const commentToTask = useSeason((state) => state.commentToTask);
  const open = useUi((state) => state.open);
  const people = season.members.filter((member) => !isObserver(member.role));
  const clean = comment.body.replace(/@\S+\s?/g, "").trim();
  const [title, setTitle] = useState(clean.length > 80 ? `${clean.slice(0, 79)}…` : clean);
  const [assignee, setAssignee] = useState<Id | "">(comment.mentions.find((id) => people.some((member) => member.id === id)) ?? "");
  const [due, setDue] = useState(7);
  return (
    <form
      className="bg-accent/40 flex flex-col gap-2 rounded-lg p-3"
      onSubmit={(event) => {
        event.preventDefault();
        const task = commentToTask(comment.id, { title, assigneeId: assignee || null, dueInDays: due });
        if (!task) return;
        toast.success(fill(t.taskMade, { key: task.key }), { action: { label: t.openTask, onClick: () => open({ kind: "task", id: task.id }) } });
        onDone();
      }}
    >
      <label className="flex flex-col gap-1 text-xs">
        <span className="col-head">{t.taskTitle}</span>
        <input value={title} onChange={(event) => setTitle(event.target.value)} className="focus-visible:border-foreground/40 bg-background h-9 rounded-md border px-2.5 text-sm outline-none" />
      </label>
      <div className="flex flex-wrap items-end gap-2">
        <label className="flex min-w-0 flex-1 flex-col gap-1 text-xs">
          <span className="col-head">{t.taskFor}</span>
          <select value={assignee} onChange={(event) => setAssignee(event.target.value)} className="focus-visible:border-foreground/40 bg-background h-9 rounded-md border px-2 text-sm outline-none">
            <option value="">{messages.workspace.unassigned}</option>
            {people.map((member) => (
              <option key={member.id} value={member.id}>
                {member.name}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-xs">
          <span className="col-head">{t.taskDue}</span>
          <select value={due} onChange={(event) => setDue(Number(event.target.value))} className="focus-visible:border-foreground/40 bg-background h-9 rounded-md border px-2 text-sm outline-none">
            {[1, 3, 7, 14].map((days) => (
              <option key={days} value={days}>
                {days === 1 ? messages.workspace.task.due1d : fill(t.inDays, { count: days })}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="flex items-center gap-2">
        <Button type="submit" size="sm" disabled={!title.trim()}>
          {t.makeTask}
        </Button>
        <Button type="button" size="sm" variant="ghost" onClick={onDone}>
          {t.cancel}
        </Button>
      </div>
    </form>
  );
}

function CommentLine({ comment, pin, pinHref, aside, children }: { comment: Comment; pin?: number; pinHref?: string; aside?: ReactNode; children?: ReactNode }) {
  const season = useSeason((state) => state.season);
  const author = season.members.find((member) => member.id === comment.authorId);
  const name = author?.name ?? t.someone;
  return (
    <div className="flex gap-2.5">
      <Who name={name} className="mt-0.5 size-6 shrink-0 text-[0.625rem]" />
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
          <span className="text-sm font-medium">{name}</span>
          {author && isObserver(author.role) ? <span className="text-muted-foreground text-xs">{messages.topbar.roles[author.role]}</span> : null}
          <span className="text-muted-foreground text-xs">{agoLabel(comment.at)}</span>
          {pin && pinHref ? (
            <Link href={pinHref} className="text-cobalt inline-flex items-center gap-0.5 text-xs font-medium underline-offset-4 hover:underline" aria-label={fill(t.pinOpen, { n: pin })}>
              <MapPin className="size-3" aria-hidden="true" />
              {fill(t.pinned, { n: pin })}
            </Link>
          ) : pin ? (
            <span className="text-cobalt inline-flex items-center gap-0.5 text-xs font-medium">
              <MapPin className="size-3" aria-hidden="true" />
              {fill(t.pinned, { n: pin })}
            </span>
          ) : null}
          {aside ? <span className="ml-auto self-center">{aside}</span> : null}
        </div>
        <Body text={comment.body} members={season.members} />
        {children}
      </div>
    </div>
  );
}

/**
 * The team's discussion of one piece of work, beside it: threads oldest first, each with its
 * replies, and a box to start another. Anyone on the team can reply; a teacher or mentor can
 * comment but not resolve or make work. Everyone on the team, adults included, reads every
 * comment, and the box says so. On the car, a thread can be pinned to a point; `pin` is a point
 * picked and waiting for its first comment.
 */
export function Comments({ on, pin = null, onPinCancel, onPinned, focus, onCar = false, className }: { on: LinkRef; pin?: Comment["pin"]; onPinCancel?: () => void; onPinned?: (comment: Comment) => void; focus?: Id | null; /** Shown beside the car, where the pins are; elsewhere a pin's name opens the car at it. */ onCar?: boolean; className?: string }) {
  const season = useSeason((state) => state.season);
  const addComment = useSeason((state) => state.addComment);
  const resolveThread = useSeason((state) => state.resolveThread);
  const deleteComment = useSeason((state) => state.deleteComment);
  const open = useUi((state) => state.open);
  const [replying, setReplying] = useState<Id | null>(null);
  const [tasking, setTasking] = useState<Id | null>(null);
  const [shown, setShown] = useState<Set<Id>>(new Set());
  const me = season.members.find((member) => member.id === season.me);
  const observer = isObserver(me?.role);
  const manager = me?.role === "manager";
  const threads = threadsOn(season, on);
  const numbers = pinNumbers(threads);

  const remove = (comment: Comment) => {
    deleteComment(comment.id);
    toast(t.deleted);
  };
  // Only the one who wrote it, or a manager keeping the page tidy, can take a comment down.
  const removable = (comment: Comment) =>
    comment.authorId === season.me || manager ? (
      <button type="button" onClick={() => remove(comment)} className="text-muted-foreground hover:text-danger -m-1 flex p-1" aria-label={t.delete}>
        <Trash2 className="size-3" aria-hidden="true" />
      </button>
    ) : null;

  return (
    <section id={`comments-${on.type}-${on.id}`} className={cn("flex scroll-mt-4 flex-col gap-3", className)} aria-label={t.title}>
      {threads.length === 0 && !pin ? <p className="text-muted-foreground text-sm">{t.none}</p> : null}
      <ol className="flex flex-col gap-3">
        {threads.map((thread) => {
          const { root, replies } = thread;
          const resolved = Boolean(root.resolved);
          const open_ = !resolved || shown.has(root.id);
          const task = root.taskId ? season.tasks.find((entry) => entry.id === root.taskId) : undefined;
          return (
            <li key={root.id} id={`comment-${root.id}`} className={cn("border-border/60 flex flex-col gap-3 rounded-xl border px-3 py-3", focus === root.id && "border-cobalt/60 ring-cobalt/20 ring-2", resolved && "bg-accent/30")}>
              {!open_ ? (
                <button type="button" onClick={() => setShown(new Set(shown).add(root.id))} className="text-muted-foreground flex items-center gap-2 text-left text-sm">
                  <Check className="text-ok size-4 shrink-0" aria-hidden="true" />
                  <span className="min-w-0 flex-1 truncate">{fill(t.resolvedLine, { name: season.members.find((member) => member.id === root.resolved!.byId)?.name ?? t.someone, text: root.body })}</span>
                  <span className="text-foreground/80 shrink-0 text-xs underline-offset-4 hover:underline">{t.show}</span>
                </button>
              ) : (
                <>
                  <CommentLine comment={root} pin={numbers.get(root.id)} pinHref={onCar || on.type !== "version" ? undefined : `/app/car?tab=viewer&version=${on.id}&comment=${root.id}`} aside={removable(root)}>
                    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
                      <button type="button" onClick={() => setReplying(replying === root.id ? null : root.id)} className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1 text-xs">
                        <CornerDownRight className="size-3" aria-hidden="true" />
                        {t.reply}
                      </button>
                      {observer ? null : (
                        <button type="button" onClick={() => resolveThread(root.id, !resolved)} className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1 text-xs">
                          {resolved ? <RotateCcw className="size-3" aria-hidden="true" /> : <Check className="size-3" aria-hidden="true" />}
                          {resolved ? t.reopen : t.resolve}
                        </button>
                      )}
                      {task ? (
                        <button type="button" onClick={() => open({ kind: "task", id: task.id })} className="text-foreground inline-flex items-center gap-1 text-xs font-medium underline-offset-4 hover:underline">
                          {fill(t.became, { key: task.key })}
                        </button>
                      ) : observer ? null : (
                        <button type="button" onClick={() => setTasking(tasking === root.id ? null : root.id)} className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1 text-xs">
                          <SquarePlus className="size-3" aria-hidden="true" />
                          {t.makeTask}
                        </button>
                      )}
                    </div>
                  </CommentLine>
                  {tasking === root.id ? <MakeTask comment={root} onDone={() => setTasking(null)} /> : null}
                  {replies.length > 0 ? (
                    <ol className="border-border/60 ml-3 flex flex-col gap-3 border-l pl-3">
                      {replies.map((reply) => (
                        <li key={reply.id}>
                          <CommentLine comment={reply} aside={removable(reply)} />
                        </li>
                      ))}
                    </ol>
                  ) : null}
                  {replying === root.id ? (
                    <div className="ml-3 pl-3">
                      <Composer
                        label={t.replyLabel}
                        placeholder={t.replyPlaceholder}
                        submit={t.reply}
                        autoFocus
                        onCancel={() => setReplying(null)}
                        onSubmit={(body) => {
                          addComment({ on, body, replyTo: root.id });
                          setReplying(null);
                        }}
                      />
                    </div>
                  ) : null}
                </>
              )}
            </li>
          );
        })}
      </ol>
      <Composer
        label={pin ? t.pinLabel : t.label}
        placeholder={pin ? t.pinPlaceholder : t.placeholder}
        submit={t.send}
        autoFocus={Boolean(pin)}
        onCancel={pin ? onPinCancel : undefined}
        onSubmit={(body) => {
          const comment = addComment({ on, body, pin });
          if (comment && pin) onPinned?.(comment);
        }}
      >
        {pin ? (
          <p className="text-cobalt flex items-center gap-1.5 text-xs font-medium">
            <MapPin className="size-3.5" aria-hidden="true" />
            {t.pinWaiting}
            {onPinCancel ? (
              <button type="button" onClick={onPinCancel} className="text-muted-foreground hover:text-foreground ml-auto" aria-label={t.cancel}>
                <X className="size-3.5" />
              </button>
            ) : null}
          </p>
        ) : null}
      </Composer>
      <p className="text-muted-foreground text-xs">{observer ? t.observerNote : t.everyone}</p>
    </section>
  );
}
