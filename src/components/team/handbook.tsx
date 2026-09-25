"use client";

import { BookOpen, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { QuickDialog } from "@/components/workspace/quick-dialog";
import { EmptyRow, Section } from "@/components/workspace/row";
import { Pill, Who } from "@/components/workspace/status";
import { When } from "@/components/workspace/when";
import { messages } from "@/lib/messages";
import { memberById } from "@/lib/season/derive";
import { useSeason } from "@/lib/season/store";

const h = messages.car.handbook;

/**
 * What the team learned, in its own words: written by hand, or filed by itself when a machining run
 * fails with its fix. Next season's team starts here instead of from nothing.
 */
export function HandbookSection() {
  const season = useSeason((state) => state.season);
  const addHandbookPage = useSeason((state) => state.addHandbookPage);
  const pages = [...season.handbook].sort((a, b) => b.at - a.at);
  return (
    <Section
      label={h.title}
      count={pages.length}
      action={
        <QuickDialog
          trigger={
            <Button size="xs" variant="ghost">
              <Plus />
              {h.add}
            </Button>
          }
          title={h.dialog.title}
          description={h.dialog.description}
          fields={[
            { key: "title", label: h.dialog.name, placeholder: h.dialog.namePlaceholder, required: true },
            { key: "body", label: h.dialog.body, required: true },
          ]}
          submit={h.dialog.submit}
          onSubmit={(values) => {
            addHandbookPage({ title: values.title!.trim(), body: values.body!.trim(), linked: null });
          }}
          success={h.dialog.saved}
        />
      }
    >
      <p className="text-muted-foreground px-2 pt-1 pb-1 text-xs text-pretty">{h.note}</p>
      {pages.length === 0 ? <EmptyRow>{h.none}</EmptyRow> : null}
      <ul className="flex flex-col">
        {pages.map((page) => (
          <li key={page.id} className="row-item flex items-start gap-3 px-3 py-2.5">
            <BookOpen className="text-muted-foreground mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="row-title text-pretty">{page.title}</span>
              <span className="text-foreground/80 text-[0.8125rem] text-pretty">{page.body}</span>
              <span className="row-meta flex flex-wrap items-center gap-x-1.5 gap-y-1">
                <span>
                  {memberById(season, page.byId)?.name ?? ""} · <When at={page.at} />
                </span>
                {/* Under the text rather than beside it, so a narrow rail never squeezes the lesson into a column. */}
                {page.auto ? <Pill>{h.auto}</Pill> : null}
              </span>
            </span>
            {page.auto ? null : <Who name={memberById(season, page.byId)?.name ?? "?"} className="shrink-0" />}
          </li>
        ))}
      </ul>
    </Section>
  );
}
