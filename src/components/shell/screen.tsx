import { Inbox } from "lucide-react";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";

/** Empty product screen: display heading plus the template's empty state. */
export function Screen({ title, empty }: { title: string; empty: string }) {
  return (
    <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
      <h1 className="font-display text-3xl md:text-4xl">{title}</h1>
      <Empty className="rounded-3xl border border-dashed">
        <EmptyHeader>
          <EmptyMedia variant="icon" className="rounded-2xl">
            <Inbox />
          </EmptyMedia>
          <EmptyTitle>{title}</EmptyTitle>
          <EmptyDescription>{empty}</EmptyDescription>
        </EmptyHeader>
      </Empty>
    </div>
  );
}
