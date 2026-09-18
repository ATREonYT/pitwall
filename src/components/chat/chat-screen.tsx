"use client";

import { ArrowUpRight, Hash, MessageSquareText, SendHorizontal, Sparkles } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/workspace/page-header";
import { Pill, Who } from "@/components/workspace/status";
import { fill, messages } from "@/lib/messages";
import { memberById, taskById } from "@/lib/season/derive";
import { useSeason } from "@/lib/season/store";
import type { Channel } from "@/lib/season/types";
import { useUi } from "@/lib/season/ui-store";
import { cn } from "@/lib/utils";

const t = messages.screens.chat;

/** Chat (SPEC §8) on the season: channels, threads and DMs; messages; a composer with /task. */
export function ChatScreen() {
  const season = useSeason((state) => state.season);
  const send = useSeason((state) => state.sendMessage);
  const markRead = useSeason((state) => state.markRead);
  const open = useUi((state) => state.open);
  const params = useSearchParams();
  const requested = params.get("channel");
  const [activeId, setActiveId] = useState<string>(requested && season.channels.some((channel) => channel.id === requested) ? requested : "ch-manufacturing");
  const [draft, setDraft] = useState("");
  const active = season.channels.find((channel) => channel.id === activeId) ?? season.channels[0]!;
  const thread = active.kind === "thread" ? active : null;
  const linked = thread?.linked;

  useEffect(() => {
    if (requested && season.channels.some((channel) => channel.id === requested)) setActiveId(requested);
  }, [requested, season.channels]);
  useEffect(() => {
    markRead(activeId);
  }, [activeId, markRead]);

  const list = season.messages.filter((message) => message.channelId === active.id);
  const online = season.members.length - 1;
  const groups: { label: string; items: Channel[] }[] = [
    { label: t.channels, items: season.channels.filter((channel) => channel.kind === "channel") },
    { label: t.threads, items: season.channels.filter((channel) => channel.kind === "thread") },
    { label: t.dms, items: season.channels.filter((channel) => channel.kind === "dm") },
  ];
  const name = active.kind === "channel" ? `#${active.name}` : active.name;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <PageHeader
        title={t.title}
        example
        actions={
          <Button variant="ghost" size="sm" className="text-brand-foreground rounded-full">
            <Sparkles />
            {t.catchUp}
          </Button>
        }
      />
      <div className="grid flex-1 md:grid-cols-[13rem_1fr]">
        <div className="flex gap-1 overflow-x-auto border-b px-3 py-2 md:hidden">
          {season.channels.map((channel) => (
            <button key={channel.id} type="button" onClick={() => setActiveId(channel.id)} className={cn("flex h-7 shrink-0 items-center gap-1.5 rounded-full border px-2.5 text-xs transition-colors", channel.id === active.id ? "border-brand/60 bg-brand/10 text-foreground" : "text-muted-foreground")}>
              {channel.kind === "channel" ? "#" : channel.kind === "thread" ? <MessageSquareText className="size-3" aria-hidden="true" /> : null}
              {channel.name}
              {channel.unread ? <span className="num bg-brand/15 text-brand-foreground rounded-full px-1.5 text-[10px]">{channel.unread}</span> : null}
            </button>
          ))}
        </div>
        <aside className="hidden flex-col md:flex md:border-r">
          {groups.map((group) => (
            <div key={group.label} className="flex flex-col py-1">
              <span className="label-mono text-muted-foreground px-4 py-1.5">{group.label}</span>
              {group.items.map((channel) => (
                <button key={channel.id} type="button" onClick={() => setActiveId(channel.id)} className={cn("hover:bg-accent/50 flex h-8 w-full items-center gap-2 px-4 text-left text-[13px]", channel.id === active.id ? "bg-accent/60 font-medium" : "text-foreground/80")}>
                  <span className="text-muted-foreground flex w-4 justify-center">{channel.kind === "channel" ? <Hash className="size-3.5" /> : channel.kind === "thread" ? <MessageSquareText className="size-3.5" /> : <Who name={channel.name} className="size-4 text-[9px]" />}</span>
                  <span className="flex-1 truncate">{channel.name}</span>
                  {channel.unread ? <span className="num bg-brand/15 text-brand-foreground rounded-full px-1.5 text-[10px]">{channel.unread}</span> : null}
                </button>
              ))}
            </div>
          ))}
        </aside>
        <section className="flex min-h-[28rem] flex-col">
          <div className="flex h-9 items-center gap-2 border-b px-4 text-xs">
            <span className="font-medium">{name}</span>
            {linked && linked.type === "task" ? (
              <button type="button" onClick={() => open({ kind: "task", id: linked.id })} className="text-brand-foreground inline-flex items-center gap-1 hover:underline">
                {t.linked.task} · {taskById(season, linked.id)?.key}
                <ArrowUpRight className="size-3" aria-hidden="true" />
              </button>
            ) : linked ? (
              <Link href={`/app/car/v/${linked.id}`} className="text-brand-foreground inline-flex items-center gap-1 hover:underline">
                {t.linked.version} · {linked.id}
                <ArrowUpRight className="size-3" aria-hidden="true" />
              </Link>
            ) : (
              <span className="text-muted-foreground">· {online} {t.online}</span>
            )}
          </div>
          <ol className="flex flex-1 flex-col gap-1 px-4 py-3" aria-label={name}>
            <li className="label-mono text-muted-foreground py-1 text-center">{t.today}</li>
            {list.map((message) => {
              const author = memberById(season, message.authorId);
              const card = message.card?.type === "task" ? taskById(season, message.card.id) : undefined;
              return (
                <li key={message.id} className="hover:bg-accent/30 -mx-2 flex gap-3 rounded-lg px-2 py-1.5">
                  <Who name={author?.name ?? "?"} className="mt-0.5 size-6 text-[10px]" />
                  <div className="flex min-w-0 flex-1 flex-col">
                    <span className="flex items-baseline gap-2">
                      <span className="text-[13px] font-semibold">{author?.name}</span>
                      <span className="num text-muted-foreground text-[11px]">{message.when}</span>
                    </span>
                    <span className={cn("text-[13px] leading-relaxed", message.body.startsWith("/") && "num text-brand-foreground text-xs")}>{message.body}</span>
                    {card ? (
                      <button type="button" onClick={() => open({ kind: "task", id: card.id })} className="hover:bg-accent/60 mt-1 flex w-fit items-center gap-2 rounded-lg border px-2.5 py-1.5 text-left text-xs transition-colors">
                        <Pill tone="brand">{card.key}</Pill>
                        <span>{card.title}</span>
                        <span className="text-muted-foreground">· {messages.workspace.status[card.status]}</span>
                      </button>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ol>
          <form
            className="flex items-center gap-2 border-t px-3 py-2"
            onSubmit={(event) => {
              event.preventDefault();
              send(active.id, draft);
              setDraft("");
            }}
          >
            <input value={draft} onChange={(event) => setDraft(event.target.value)} placeholder={fill(t.composer, { channel: name })} aria-label={fill(t.composer, { channel: name })} className="placeholder:text-muted-foreground h-9 flex-1 bg-transparent text-sm outline-none" />
            <Button type="submit" size="icon-sm" className="rounded-full" aria-label={t.send} disabled={!draft.trim()}>
              <SendHorizontal />
            </Button>
          </form>
          <p className="text-muted-foreground border-t px-4 py-1.5 text-[11px]">{t.slash}</p>
        </section>
      </div>
    </div>
  );
}
