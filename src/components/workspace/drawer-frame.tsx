"use client";

import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useUi } from "@/lib/season/ui-store";

/** Label/value line inside a drawer. */
export function Line({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="row-item flex min-h-10 items-center gap-4 px-5 py-2 text-[0.875rem]">
      <span className="text-muted-foreground w-24 shrink-0">{label}</span>
      <span className="flex min-w-0 flex-1 items-center gap-2">{children}</span>
    </div>
  );
}

export function Frame({ open, title, kicker, description, children }: { open: boolean; title: React.ReactNode; kicker?: React.ReactNode; description: string; children: React.ReactNode }) {
  const close = useUi((state) => state.close);
  return (
    <Sheet open={open} onOpenChange={(next) => !next && close()}>
      <SheetContent side="right" className="flex w-full flex-col gap-0 p-0 sm:max-w-md">
        <SheetHeader className="gap-1 border-b px-5 py-4">
          {kicker ? <div className="label-quiet text-muted-foreground">{kicker}</div> : null}
          <SheetTitle className="text-[0.9375rem] leading-snug font-semibold">{title}</SheetTitle>
          <SheetDescription className="sr-only">{description}</SheetDescription>
        </SheetHeader>
        {/* Rows keep their height and the drawer scrolls, rather than squeezing rows together when it is full. */}
        <div className="flex flex-1 flex-col overflow-y-auto [&>*]:shrink-0">{children}</div>
      </SheetContent>
    </Sheet>
  );
}

