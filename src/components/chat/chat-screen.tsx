"use client";

import { Hash, MessageSquareText, SendHorizontal, Sparkles } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/workspace/page-header";
import { Pill, Who } from "@/components/workspace/status";
import { fill, messages } from "@/lib/messages";
import { cn } from "@/lib/utils";

const t = messages.screens.chat;
const d = messages.demo.chat;

/** Chat (SPEC §8): channels, threads and DMs on the left, messages and the composer on the right. Example until T12. */
export function ChatScreen() {
  const [draft, setDraft] = useState("");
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
      <div className="grid flex-1 md:grid-cols-[14rem_1fr]">
        <aside className="flex flex-col border-b md:border-r md:border-b-0">
          <Group label={t.channels}>
            {d.channels.map((channel) => (
              <Item key={channel.id} active={channel.name === d.active} icon={<Hash className="size-3.5" />} label={channel.name.replace("#", "")} badge={channel.unread} />
            ))}
          </Group>
          <Group label={t.threads}>
            {d.threads.map((thread) => (
              <Item key={thread.id} icon={<MessageSquareText className="size-3.5" />} label={thread.title} badge={thread.count} />
            ))}
          </Group>
          <Group label={t.dms}>
            {d.dms.map((dm) => (
              <Item key={dm.id} icon={<Who name={dm.name} className="size-4 text-[9px]" />} label={dm.name} />
            ))}
          </Group>
        </aside>
        <section className="flex min-h-[28rem] flex-col">
          <div className="flex h-9 items-center gap-2 border-b px-4 text-xs">
            <span className="font-medium">{d.active}</span>
            <span className="text-muted-foreground">
              · {d.online} {t.online}
            </span>
          </div>
          <ol className="flex flex-1 flex-col gap-1 px-4 py-3" aria-label={d.active}>
            <li className="label-mono text-muted-foreground py-1 text-center">{t.today}</li>
            {d.messages.map((message) => (
              <li key={message.id} className="hover:bg-accent/30 -mx-2 flex gap-3 rounded-lg px-2 py-1.5">
                <Who name={message.author} className="mt-0.5 size-6 text-[10px]" />
                <div className="flex min-w-0 flex-1 flex-col">
                  <span className="flex items-baseline gap-2">
                    <span className="text-[13px] font-semibold">{message.author}</span>
                    <span className="num text-muted-foreground text-[11px]">{message.when}</span>
                  </span>
                  <span className={cn("text-[13.5px] leading-relaxed", "card" in message && "num text-brand-foreground text-xs")}>{message.body}</span>
                  {"card" in message && message.card ? (
                    <span className="mt-1 flex w-fit items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs">
                      <Pill tone="brand">{messages.nav.plan}</Pill>
                      {message.card}
                    </span>
                  ) : null}
                </div>
              </li>
            ))}
          </ol>
          <form
            className="flex items-center gap-2 border-t px-3 py-2"
            onSubmit={(event) => {
              event.preventDefault();
              setDraft("");
            }}
          >
            <input
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder={fill(t.composer, { channel: d.active })}
              aria-label={fill(t.composer, { channel: d.active })}
              className="placeholder:text-muted-foreground h-9 flex-1 bg-transparent text-sm outline-none"
            />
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

function Group({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col py-1">
      <span className="label-mono text-muted-foreground px-4 py-1.5">{label}</span>
      {children}
    </div>
  );
}

function Item({ icon, label, badge, active = false }: { icon: React.ReactNode; label: string; badge?: number; active?: boolean }) {
  return (
    <button type="button" className={cn("hover:bg-accent/50 flex h-8 w-full items-center gap-2 px-4 text-left text-[13px]", active ? "bg-accent/60 font-medium" : "text-foreground/80")}>
      <span className="text-muted-foreground flex w-4 justify-center">{icon}</span>
      <span className="flex-1 truncate">{label}</span>
      {badge ? <span className="num bg-brand/15 text-brand-foreground rounded-full px-1.5 text-[10px]">{badge}</span> : null}
    </button>
  );
}
