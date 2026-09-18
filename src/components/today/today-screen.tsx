import { ArrowRight, MessageSquare, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { Countdown } from "@/components/today/countdown";
import { TaskList } from "@/components/today/task-list";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { fill, messages } from "@/lib/messages";
import type { TodayData } from "@/lib/today/types";
import { cn } from "@/lib/utils";

const t = messages.screens.today;

/**
 * Today (SPEC §4.2): countdown, my next three tasks, who I am blocking, the weekly check-in,
 * warnings, unread chat. Pure presentation; the page supplies the data.
 */
export function TodayScreen({ data, embedded = false, className }: { data: TodayData; embedded?: boolean; className?: string }) {
  return (
    <div className={cn("flex flex-col gap-5", embedded ? "p-4 sm:p-5" : "p-4 md:p-6", className)}>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col gap-1">
          {embedded ? <span className="font-display text-2xl">{t.title}</span> : <h1 className="font-display text-3xl md:text-4xl">{t.title}</h1>}
          <span className="text-muted-foreground text-sm">{data.team}</span>
        </div>
        {data.example ? (
          <Badge variant="outline" className="rounded-full">
            {t.example}
          </Badge>
        ) : null}
      </div>

      <Countdown event={data.event} />

      <div className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="flex flex-col gap-4">
          <TaskList tasks={data.tasks} />
          <Card className="gap-3 py-5">
            <CardHeader className="px-5">
              <CardTitle className="font-display text-xl">{t.blocking.title}</CardTitle>
            </CardHeader>
            <CardContent className="px-5">
              {data.blocking.length === 0 ? (
                <p className="text-muted-foreground text-sm">{t.blocking.empty}</p>
              ) : (
                <ul className="flex flex-col gap-2">
                  {data.blocking.map((item) => (
                    <li key={item.id} className="flex flex-wrap items-baseline gap-x-2 text-sm">
                      <span className="font-medium">{item.title}</span>
                      <span className="text-muted-foreground">
                        {item.owner} {t.blocking.waitsOn}
                      </span>
                      <span className="text-brand-foreground">{item.waitsOn}</span>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="flex flex-col gap-4">
          <Card className="border-brand/30 bg-brand/5 gap-3 py-5">
            <CardHeader className="px-5">
              <CardTitle className="font-display text-xl">{t.checkin.title}</CardTitle>
              <CardDescription>
                {fill(t.checkin.week, { week: data.week })} · {t.checkin.body}
              </CardDescription>
            </CardHeader>
            <CardContent className="px-5">
              <Button className="rounded-full" size="sm">
                {t.checkin.action}
                <ArrowRight />
              </Button>
            </CardContent>
          </Card>

          <Card className="gap-3 py-5">
            <CardHeader className="px-5">
              <CardTitle className="font-display flex items-center gap-2 text-xl">
                <TriangleAlert className="text-warn size-4" aria-hidden="true" />
                {t.warnings.title}
              </CardTitle>
            </CardHeader>
            <CardContent className="px-5">
              <ul className="flex flex-col gap-3">
                {data.warnings.map((warning) => (
                  <li key={warning.id} className="flex items-start justify-between gap-3 text-sm">
                    <span>{warning.text}</span>
                    <Button variant="ghost" size="xs" className="shrink-0 rounded-full">
                      {t.warnings.turn}
                    </Button>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>

          <Card className="gap-3 py-5">
            <CardHeader className="px-5">
              <CardTitle className="font-display flex items-center gap-2 text-xl">
                <MessageSquare className="text-brand-foreground size-4" aria-hidden="true" />
                {t.chat.title}
                <Badge className="rounded-full">{fill(t.chat.unread, { count: data.chat.unread })}</Badge>
              </CardTitle>
              <CardDescription>{data.chat.channel}</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-3 px-5">
              <p className="text-sm">{data.chat.latest}</p>
              <Link href="/app/chat" className="text-brand-foreground inline-flex items-center gap-1 text-sm font-medium">
                {t.chat.open}
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
