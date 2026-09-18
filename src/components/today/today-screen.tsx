import { ArrowRight, ClipboardPen, MessageSquare, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { Countdown } from "@/components/today/countdown";
import { TaskList } from "@/components/today/task-list";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/workspace/callout";
import { PageHeader } from "@/components/workspace/page-header";
import { EmptyRow, Row, Section } from "@/components/workspace/row";
import { Pill } from "@/components/workspace/status";
import { fill, messages } from "@/lib/messages";
import type { TodayData } from "@/lib/today/types";
import { cn } from "@/lib/utils";

const t = messages.screens.today;

/**
 * Today (SPEC §4.2) as a column of sections: countdown, my next three tasks, who I am blocking,
 * the weekly check-in, warnings, unread chat. Rows and hairlines; no cards.
 */
export function TodayScreen({ data, embedded = false, className }: { data: TodayData; embedded?: boolean; className?: string }) {
  return (
    <div className={cn("flex flex-col", className)}>
      {embedded ? (
        <div className="flex h-11 items-center gap-3 border-b px-4 md:px-6">
          <span className="text-[15px] font-semibold tracking-tight">{t.title}</span>
          <span className="text-muted-foreground text-xs">{data.team}</span>
          {data.example ? <Pill className="ml-auto">{t.example}</Pill> : null}
        </div>
      ) : (
        <PageHeader title={t.title} example={data.example} actions={<span className="text-muted-foreground text-xs">{data.team}</span>} />
      )}

      <Countdown event={data.event} />

      <Callout icon={<ClipboardPen className="size-4" />} action={<Button size="xs" className="rounded-full">{t.checkin.action}<ArrowRight /></Button>}>
        <span className="font-medium">{t.checkin.title}</span> <span className="text-muted-foreground">· {fill(t.checkin.week, { week: data.week })} · {t.checkin.body}</span>
      </Callout>

      <TaskList tasks={data.tasks} />

      <Section label={t.blocking.title} count={data.blocking.length}>
        {data.blocking.length === 0 ? (
          <EmptyRow>{t.blocking.empty}</EmptyRow>
        ) : (
          data.blocking.map((item) => (
            <Row
              key={item.id}
              leading={<TriangleAlert className="text-warn size-4" aria-hidden="true" />}
              title={item.title}
              meta={`${item.owner} ${t.blocking.waitsOn} ${item.waitsOn}`}
              trailing={<Pill tone="warn">{item.owner}</Pill>}
            />
          ))
        )}
      </Section>

      <Section label={t.warnings.title} count={data.warnings.length}>
        {data.warnings.map((warning) => (
          <Row
            key={warning.id}
            leading={<span className="bg-warn size-1.5 rounded-full" aria-hidden="true" />}
            title={<span className="font-normal">{warning.text}</span>}
            trailing={
              <Button variant="ghost" size="xs" className="text-brand-foreground rounded-full">
                {t.warnings.turn}
              </Button>
            }
          />
        ))}
      </Section>

      <Section label={t.chat.title}>
        <Row
          leading={<MessageSquare className="text-brand-foreground size-4" aria-hidden="true" />}
          title={data.chat.latest}
          meta={data.chat.channel}
          size="tall"
          trailing={
            <>
              <Pill tone="brand">{fill(t.chat.unread, { count: data.chat.unread })}</Pill>
              <Link href="/app/chat" className="text-brand-foreground hidden items-center gap-1 text-xs font-medium sm:inline-flex">
                {t.chat.open}
                <ArrowRight className="size-3" aria-hidden="true" />
              </Link>
            </>
          }
        />
      </Section>
    </div>
  );
}
