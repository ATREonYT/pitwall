"use client";

import { ArrowUpRight, Hash, MessageSquareText, SendHorizontal, Sparkles } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/workspace/page-header";
import { Pill, Who } from "@/components/workspace/status";
import { fill, messages } from "@/lib/messages";
import { COMMANDS, matchCommands, type CommandResult } from "@/lib/season/commands";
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
  const hints = matchCommands(draft);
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
        example
        actions={
          <Button variant="ghost" size="sm" className="text-brand-foreground">
            <Sparkles />
            {c.catchUp}
          </Button>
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
            {hints.length > 0 ? (
              <div className="bg-popover border-border/60 absolute right-1 bottom-full left-1 z-20 mb-1 overflow-hidden rounded-xl border">
                <div className="label-mono text-muted-foreground/70 px-3 pt-2 pb-1">{c.commands.title}</div>
                {hints.map((command) => (
                  <button
                    key={command.name}
                    type="button"
                    onClick={() => {
                      setDraft(`/${command.name} `);
                      inputRef.current?.focus();
                    }}
                    className="hover:bg-accent/60 flex w-full items-baseline gap-3 px-3 py-1.5 text-left"
                  >
                    <span className="num text-brand-foreground text-xs">{command.args}</span>
                    <span className="text-muted-foreground truncate text-xs">{command.help}</span>
                  </button>
                ))}
              </div>
            ) : null}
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
                  setResult(null);
                }}
                onKeyDown={(event) => {
                  if (event.key === "Tab" && hints[0]) {
                    event.preventDefault();
                    setDraft(`/${hints[0].name} `);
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
