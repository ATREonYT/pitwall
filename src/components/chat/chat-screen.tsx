"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowUpRight, CornerDownLeft, Hash, MessageSquareText, SendHorizontal, Sparkles } from "lucide-react";
import Link from "@/lib/workspace-navigation";
import { useSearchParams } from "@/lib/workspace-navigation";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { PageHeader } from "@/components/workspace/page-header";
import { Pill, Who } from "@/components/workspace/status";
import { fill, messages } from "@/lib/messages";
import { COMMANDS, activeCommand, matchCommands, type CommandGroup, type CommandResult, type CommandSpec } from "@/lib/season/commands";
import { memberById, taskById } from "@/lib/season/derive";
import { useSeason } from "@/lib/season/store";
import type { Channel, Message } from "@/lib/season/types";
import { useUi } from "@/lib/season/ui-store";
import { cn } from "@/lib/utils";

const t = messages.workspace;
const c = messages.screens.chat;
const minutes = (when: string) => {
  const match = /^(\d{1,2}):(\d{2})$/.exec(when);
  return match ? Number(match[1]) * 60 + Number(match[2]) : Number.NaN;
};

/** Chat (SPEC §8) on the season: channels, threads and DMs; messages grouped by author; a composer with /task. */
export function ChatScreen() {
  const season = useSeason((state) => state.season);
  const send = useSeason((state) => state.sendMessage);
  const markRead = useSeason((state) => state.markRead);
  const open = useUi((state) => state.open);
  const params = useSearchParams();
  const requested = params.get("channel");
  const [activeId, setActiveId] = useState<string>(requested && season.channels.some((channel) => channel.id === requested) ? requested : "ch-manufacturing");
  const [draft, setDraft] = useState("");
  const [result, setResult] = useState<CommandResult | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const reduced = useReducedMotion();
  const [cursor, setCursor] = useState(0);
  const hints = matchCommands(draft);
  const writing = activeCommand(draft);
  const groupedHints = (["make", "change", "find", "you"] as CommandGroup[])
    .map((group) => ({ group, items: hints.filter((command) => command.group === group) }))
    .filter((entry) => entry.items.length > 0);
  const chosen = hints[Math.min(cursor, Math.max(hints.length - 1, 0))];

  function complete(command: CommandSpec | undefined) {
    if (!command) return;
    setDraft(`/${command.name} `);
    setCursor(0);
    inputRef.current?.focus();
  }
  const active = season.channels.find((channel) => channel.id === activeId) ?? season.channels[0]!;
  const linked = active.kind === "thread" ? active.linked : null;

  useEffect(() => {
    if (requested && season.channels.some((channel) => channel.id === requested)) setActiveId(requested);
  }, [requested, season.channels]);
  useEffect(() => {
    markRead(activeId);
  }, [activeId, markRead]);

  const list = season.messages.filter((message) => message.channelId === active.id);
  const online = season.members.length - 1;
  const groups: { label: string; items: Channel[] }[] = [
    { label: c.channels, items: season.channels.filter((channel) => channel.kind === "channel") },
    { label: c.threads, items: season.channels.filter((channel) => channel.kind === "thread") },
    { label: c.dms, items: season.channels.filter((channel) => channel.kind === "dm") },
  ];
  const name = active.kind === "channel" ? `#${active.name}` : active.name;
  const grouped = (message: Message, index: number) => {
    const previous = list[index - 1];
    return Boolean(previous && previous.authorId === message.authorId && Math.abs(minutes(message.when) - minutes(previous.when)) <= 5);
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <PageHeader
        title={c.title}
        subtitle={c.blurb}
        example
        actions={
          <Dialog>
            <DialogTrigger asChild>
              <Button variant="ghost" size="sm" className="text-brand-foreground">
                <Sparkles />
                {c.catchUp}
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-lg">
              <DialogHeader>
                <DialogTitle>{c.catchUpDialog.title}</DialogTitle>
                <DialogDescription>{fill(c.catchUpDialog.body, { channel: active.name })}</DialogDescription>
              </DialogHeader>
              <CatchUp messages={list} unread={active.unread} me={season.me} members={season.members} />
            </DialogContent>
          </Dialog>
        }
      />
      <div className="grid flex-1 grid-rows-[auto_1fr] gap-3 px-4 pb-4 md:grid-cols-[13rem_1fr] md:grid-rows-1 md:px-6 md:pb-5">
        <div className="flex gap-1.5 overflow-x-auto pb-1 md:hidden">
          {season.channels.map((channel) => (
            <button key={channel.id} type="button" onClick={() => setActiveId(channel.id)} className={cn("flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3 text-xs transition-colors", channel.id === active.id ? "border-brand/60 bg-brand/10 text-foreground" : "border-border/50 text-muted-foreground")}>
              {channel.kind === "channel" ? "#" : channel.kind === "thread" ? <MessageSquareText className="size-3" aria-hidden="true" /> : null}
              {channel.name}
              {channel.unread ? <span className="num text-brand-foreground text-[0.625rem]">{channel.unread}</span> : null}
            </button>
          ))}
        </div>
        <aside className="bg-panel border-border/50 hidden flex-col rounded-xl border p-1 md:flex">
          {groups.map((group) => (
            <div key={group.label} className="flex flex-col pb-1.5">
              <span className="label-mono text-muted-foreground/70 px-3 py-1.5">{group.label}</span>
              {group.items.map((channel) => (
                <button key={channel.id} type="button" onClick={() => setActiveId(channel.id)} className={cn("hover:bg-accent/50 row-item relative flex h-8 w-full items-center gap-2 px-3 text-left text-[0.8125rem]", channel.id === active.id ? "bg-accent/70 font-medium" : "text-foreground/80")}>
                  {channel.id === active.id ? <span className="bg-brand absolute inset-y-2 left-0.5 w-0.5 rounded-full" aria-hidden="true" /> : null}
                  <span className="text-muted-foreground flex w-4 justify-center">{channel.kind === "channel" ? <Hash className="size-3.5" /> : channel.kind === "thread" ? <MessageSquareText className="size-3.5" /> : <Who name={channel.name} className="size-4 text-[0.5625rem]" />}</span>
                  <span className="flex-1 truncate">{channel.name}</span>
                  {channel.unread ? <span className="num text-brand-foreground text-[0.6875rem]">{channel.unread}</span> : null}
                </button>
              ))}
            </div>
          ))}
        </aside>
        <section className="bg-panel border-border/50 flex min-h-[28rem] flex-col overflow-hidden rounded-xl border">
          <div className="flex h-11 items-center gap-3 px-4 text-xs">
            <span className="font-medium">{name}</span>
            {linked && linked.type === "task" ? (
              <button type="button" onClick={() => open({ kind: "task", id: linked.id })} className="text-brand-foreground inline-flex items-center gap-1 hover:underline">
                {c.linked.task} · <span className="num">{taskById(season, linked.id)?.key}</span>
                <ArrowUpRight className="size-3" aria-hidden="true" />
              </button>
            ) : linked ? (
              <Link href={`/app/car/v/${linked.id}`} className="text-brand-foreground inline-flex items-center gap-1 hover:underline">
                {c.linked.version} · <span className="num">{linked.id}</span>
                <ArrowUpRight className="size-3" aria-hidden="true" />
              </Link>
            ) : (
              <span className="text-muted-foreground num">
                {online} {c.online}
              </span>
            )}
            <span className="num text-muted-foreground ml-auto">{list.length}</span>
          </div>
          <ol className="flex flex-1 flex-col px-3 py-2" aria-label={name}>
            <li className="flex items-center justify-center py-2">
              <span className="bg-accent/70 label-mono text-muted-foreground rounded-full px-2.5 py-1">{c.today}</span>
            </li>
            {list.map((message, index) => {
              const author = memberById(season, message.authorId);
              const card = message.card?.type === "task" ? taskById(season, message.card.id) : undefined;
              const versionCard = message.card?.type === "version" ? season.versions.find((entry) => entry.id === message.card?.id) : undefined;
              const compact = grouped(message, index);
              return (
                <li key={message.id} className={cn("hover:bg-accent/40 group flex gap-3 rounded-lg px-2", compact ? "py-0.5" : "mt-2 py-1")}>
                  {compact ? <span className="num text-muted-foreground/0 group-hover:text-muted-foreground w-6 shrink-0 pt-1 text-[0.625rem]">{message.when}</span> : <Who name={author?.name ?? "?"} className="mt-0.5 size-6 text-[0.625rem]" />}
                  <div className="flex min-w-0 flex-1 flex-col">
                    {!compact ? (
                      <span className="flex items-baseline gap-2">
                        <span className="text-[0.8125rem] font-semibold">{author?.name}</span>
                        <span className="num text-muted-foreground text-[0.625rem]">{message.when}</span>
                      </span>
                    ) : null}
                    <span className={cn("text-[0.8125rem] leading-relaxed", message.body.startsWith("/") && "num text-brand-foreground text-xs")}>{message.body}</span>
                    {card ? (
                      <button type="button" onClick={() => open({ kind: "task", id: card.id })} className="hover:bg-accent/60 border-border/50 mt-1 flex w-fit items-center gap-2 rounded-lg border px-2.5 py-1.5 text-left text-xs transition-colors">
                        <Pill tone="brand">{card.key}</Pill>
                        <span>{card.title}</span>
                        <span className="text-muted-foreground">· {t.status[card.status]}</span>
                      </button>
                    ) : null}
                    {versionCard ? (
                      <Link href={`/app/car/v/${versionCard.id}`} className="hover:bg-accent/60 border-border/50 mt-1 flex w-fit items-center gap-2 rounded-lg border px-2.5 py-1.5 text-left text-xs transition-colors">
                        <Pill tone="brand">{versionCard.id}</Pill>
                        <span>{versionCard.name}</span>
                        <span className="text-muted-foreground">· {versionCard.decision}</span>
                      </Link>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ol>
          <div className="relative">
            <AnimatePresence>
              {hints.length > 0 ? (
                <motion.div
                  key="hints"
                  initial={reduced ? { opacity: 0 } : { opacity: 0, y: 10, scale: 0.98 }}
                  animate={reduced ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
                  exit={reduced ? { opacity: 0 } : { opacity: 0, y: 8, scale: 0.98, transition: { duration: 0.12, ease: "easeIn" } }}
                  transition={{ type: "spring", stiffness: 420, damping: 32, mass: 0.7 }}
                  style={{ transformOrigin: "bottom center" }}
                  className="bg-popover border-border/60 absolute right-1 bottom-full left-1 z-20 mb-1.5 overflow-hidden rounded-xl border shadow-xl"
                >
                  <div className="flex max-h-72 flex-col overflow-y-auto py-1">
                    {groupedHints.map(({ group, items }) => (
                      <div key={group} className="flex flex-col">
                        <div className="col-head px-3 pt-2 pb-1">{c.commands.groups[group]}</div>
                        {items.map((command) => {
                          const selected = chosen?.name === command.name;
                          return (
                            <motion.button
                              key={command.name}
                              type="button"
                              layout={!reduced}
                              ref={selected ? (node) => node?.scrollIntoView({ block: "nearest" }) : undefined}
                              onMouseEnter={() => setCursor(hints.indexOf(command))}
                              onClick={() => complete(command)}
                              className={cn("flex w-full items-baseline gap-3 px-3 py-1.5 text-left transition-colors", selected ? "bg-accent/70" : "hover:bg-accent/40")}
                            >
                              <span className={cn("num shrink-0 text-xs", selected ? "text-brand-foreground" : "text-foreground/80")}>/{command.name}</span>
                              <span className="text-muted-foreground min-w-0 flex-1 truncate text-xs">{command.help}</span>
                              <span className="num text-muted-foreground/60 hidden shrink-0 text-[0.625rem] sm:inline">{command.args.replace(`/${command.name}`, "").trim()}</span>
                            </motion.button>
                          );
                        })}
                      </div>
                    ))}
                  </div>
                  <div className="border-hairline text-muted-foreground/70 flex items-center gap-3 border-t px-3 py-1.5 text-[0.625rem]">
                    <span className="num">↑ ↓</span>
                    <span className="num">tab</span>
                    <span className="num">esc</span>
                    <span className="ml-auto truncate">{chosen?.example}</span>
                  </div>
                </motion.div>
              ) : null}
            </AnimatePresence>

            <AnimatePresence>
              {writing && hints.length === 0 ? (
                <motion.div
                  key="writing"
                  initial={reduced ? { opacity: 0 } : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reduced ? { opacity: 0 } : { opacity: 0, y: 4, transition: { duration: 0.1 } }}
                  transition={{ type: "spring", stiffness: 420, damping: 34 }}
                  className="border-border/50 bg-panel-raised mx-1 mb-1.5 flex items-center gap-2.5 rounded-lg border px-3 py-1.5 text-xs"
                >
                  <span className="num text-brand-foreground shrink-0">/{writing.name}</span>
                  <span className="text-muted-foreground min-w-0 flex-1 truncate">{writing.help}</span>
                  <span className="text-muted-foreground/70 hidden shrink-0 items-center gap-1 sm:flex">
                    <CornerDownLeft className="size-3" aria-hidden="true" />
                    {c.result.willDo}
                  </span>
                </motion.div>
              ) : null}
            </AnimatePresence>
            {result && result.kind !== "sent" ? (
              <div className={cn("border-border/60 bg-panel-raised mx-1 mb-1 rounded-lg border px-3 py-2 text-xs", result.kind === "error" && "border-danger/40 text-danger")}>
                {result.kind === "help" ? (
                  <div className="flex flex-col gap-1">
                    <span className="label-mono text-muted-foreground">{c.result.helpTitle}</span>
                    {COMMANDS.map((command) => (
                      <span key={command.name} className="flex flex-wrap items-baseline gap-2">
                        <span className="num text-brand-foreground">{command.args}</span>
                        <span className="text-muted-foreground">{command.help}</span>
                      </span>
                    ))}
                  </div>
                ) : result.kind === "list" ? (
                  <div className="flex flex-col gap-1">
                    <span className="col-head">{result.title}</span>
                    {result.items.map((item) => (
                      <button key={item.id} type="button" onClick={() => open({ kind: "task", id: item.id })} className="hover:bg-accent/50 -mx-1.5 flex items-baseline gap-2 rounded-md px-1.5 py-0.5 text-left">
                        <span className="num text-brand-foreground shrink-0">{item.key}</span>
                        <span className="truncate">{item.text}</span>
                      </button>
                    ))}
                  </div>
                ) : result.kind === "notice" || result.kind === "error" ? (
                  result.text
                ) : null}
              </div>
            ) : null}
            <form
              className="border-border/50 m-1 mt-0 flex items-center gap-2 rounded-lg border px-3 py-1.5"
              onSubmit={(event) => {
                event.preventDefault();
                const outcome = send(active.id, draft);
                if (outcome.kind === "ui") open({ kind: "checkin" });
                setResult(outcome.kind === "sent" ? null : outcome);
                if (outcome.kind !== "error") setDraft("");
              }}
            >
              <input
                ref={inputRef}
                value={draft}
                onChange={(event) => {
                  setDraft(event.target.value);
                  setCursor(0);
                  setResult(null);
                }}
                onKeyDown={(event) => {
                  if (hints.length === 0) return;
                  if (event.key === "ArrowDown") {
                    event.preventDefault();
                    setCursor((current) => (current + 1) % hints.length);
                  } else if (event.key === "ArrowUp") {
                    event.preventDefault();
                    setCursor((current) => (current - 1 + hints.length) % hints.length);
                  } else if (event.key === "Tab" || event.key === "Enter") {
                    event.preventDefault();
                    complete(chosen);
                  } else if (event.key === "Escape") {
                    event.preventDefault();
                    setDraft("");
                  }
                }}
                placeholder={fill(c.composer, { channel: name })}
                aria-label={fill(c.composer, { channel: name })}
                className="placeholder:text-muted-foreground h-9 flex-1 bg-transparent text-sm outline-none"
              />
              <Button type="submit" size="icon-sm" aria-label={c.send} disabled={!draft.trim()}>
                <SendHorizontal />
              </Button>
            </form>
          </div>
          <p className="text-muted-foreground/70 px-4 pb-2 font-mono text-[0.65625rem]">{c.commands.hint}</p>
        </section>
      </div>
    </div>
  );
}


/**
 * The unread messages, compacted, mentions of you first. It is the catch-up the spec calls A7,
 * without the model: the messages are all here, so a list of them is a summary a person can trust.
 */
function CatchUp({ messages: list, unread, me, members }: { messages: Message[]; unread: number; me: string; members: { id: string; name: string }[] }) {
  const mine = members.find((member) => member.id === me)?.name ?? "";
  const recent = list.slice(-Math.max(unread, 5));
  const mentions = recent.filter((message) => mine && message.body.includes(`@${mine}`));
  const rest = recent.filter((message) => !mentions.includes(message));
  const nameOf = (id: string) => members.find((member) => member.id === id)?.name ?? "";
  const line = (message: Message) => (
    <li key={message.id} className="flex gap-2 text-sm">
      <span className="text-muted-foreground w-12 shrink-0 truncate text-xs">{nameOf(message.authorId)}</span>
      <span className="min-w-0 flex-1">{message.body.length > 140 ? `${message.body.slice(0, 140)}…` : message.body}</span>
    </li>
  );
  if (recent.length === 0) return <p className="text-muted-foreground text-sm">{c.catchUpDialog.none}</p>;
  return (
    <div className="flex flex-col gap-3">
      {mentions.length > 0 ? (
        <div className="flex flex-col gap-1.5">
          <span className="col-head">{c.catchUpDialog.mentions}</span>
          <ul className="flex flex-col gap-1.5">{mentions.map(line)}</ul>
        </div>
      ) : null}
      {rest.length > 0 ? (
        <div className="flex flex-col gap-1.5">
          <span className="col-head">{c.catchUpDialog.rest}</span>
          <ul className="flex flex-col gap-1.5">{rest.map(line)}</ul>
        </div>
      ) : null}
      <p className="text-muted-foreground text-xs">{c.catchUpDialog.done}</p>
    </div>
  );
}
