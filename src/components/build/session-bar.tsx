"use client";

import { Camera, Flag } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { useNow } from "@/components/build/use-now";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { fill, messages } from "@/lib/messages";
import { shrinkPhoto } from "@/lib/photo";
import { dayLabel } from "@/lib/season/labels";
import { useSeason } from "@/lib/season/store";
import { useUi } from "@/lib/season/ui-store";
import { cn } from "@/lib/utils";

const s = messages.build.session.bar;

/** "23 min", or "1 h 05 min" once it runs past the hour. */
export function elapsedLabel(minutes: number): string {
  if (minutes < 60) return fill(s.elapsed, { minutes });
  return fill(s.elapsedHours, { hours: Math.floor(minutes / 60), minutes: String(minutes % 60).padStart(2, "0") });
}

/**
 * The stint someone is in the middle of, kept in sight on every screen: the part and the version
 * it is for, what they said they would have done by the end, how long it has run, and the three
 * things a session needs at hand. A photo goes straight to the portfolio's evidence, "Stuck" tells
 * the team what is in the way, and "Park it" ends the stint with the next step, which is the
 * handover the next person reads.
 */
export function SessionBar() {
  const season = useSeason((state) => state.season);
  const addEvidence = useSeason((state) => state.addEvidence);
  const flagStuck = useSeason((state) => state.flagStuck);
  const open = useUi((state) => state.open);
  const now = useNow(15_000);
  const camera = useRef<HTMLInputElement>(null);
  const [stuckOpen, setStuckOpen] = useState(false);
  const [note, setNote] = useState("");
  const session = season.sessions.find((entry) => entry.memberId === season.me);
  if (!session) return null;
  const part = season.build.parts.find((entry) => entry.id === session.partId);
  const version = session.versionId ?? season.versions[0]?.id ?? null;
  const minutes = now !== null ? Math.max(0, Math.floor((now - session.startedAt) / 60_000)) : null;
  const where = part ? part.name : messages.build.session.title;

  const takePhoto = async (file: File | undefined) => {
    if (!file) return;
    try {
      const image = await shrinkPhoto(file);
      addEvidence({ type: "photo", title: fill(s.photoTitle, { part: where, when: dayLabel() }), section: "design_engineering", linked: part ? { type: "part", id: part.id } : version ? { type: "version", id: version } : null, image, tag: "manufacturing" });
      toast.success(s.photoAdded);
    } catch {
      toast.error(s.photoFailed);
    }
  };

  return (
    <div className="session-bar pointer-events-none sticky z-30 flex justify-center px-2 md:px-4" role="region" aria-label={s.label}>
      <div className="bg-background/95 border-border pointer-events-auto flex w-full max-w-3xl flex-col gap-2 rounded-2xl border px-3 py-2.5 shadow-lg backdrop-blur-sm sm:flex-row sm:items-center sm:gap-3 sm:py-2">
        <div className="flex min-w-0 flex-1 items-center gap-2.5">
          <span className="session-live bg-ok size-2 shrink-0 rounded-full" aria-hidden="true" />
          <span className="sr-only">{s.working}</span>
          <span className="flex min-w-0 flex-col">
            <span className="flex min-w-0 items-baseline gap-1.5 text-sm">
              {part ? (
                <button type="button" onClick={() => open({ kind: "part", id: part.id })} className="truncate font-medium hover:underline" aria-label={fill(s.open, { part: part.name })}>
                  {part.name}
                </button>
              ) : (
                <span className="truncate font-medium">{where}</span>
              )}
              {version ? <span className="num text-muted-foreground shrink-0 text-xs">{fill(s.onVersion, { version })}</span> : null}
            </span>
            {session.goal ? <span className="text-muted-foreground truncate text-xs">{fill(messages.build.session.by, { goal: session.goal })}</span> : null}
          </span>
          {minutes !== null ? <span className="num text-muted-foreground ml-auto shrink-0 text-xs tabular-nums sm:ml-2">{elapsedLabel(minutes)}</span> : null}
        </div>
        <div className="flex items-center gap-1.5">
          <input ref={camera} type="file" accept="image/*" capture="environment" className="hidden" onChange={(event) => { void takePhoto(event.target.files?.[0]); event.target.value = ""; }} />
          <Button size="sm" variant="ghost" onClick={() => camera.current?.click()}>
            <Camera />
            {s.photo}
          </Button>
          {part ? (
            <Popover open={stuckOpen} onOpenChange={(next) => { setStuckOpen(next); if (next) setNote(part.stuck); }}>
              <PopoverTrigger asChild>
                <Button size="sm" variant="ghost" className={cn(part.stuck && "text-warn")}>
                  <Flag />
                  {s.stuck}
                </Button>
              </PopoverTrigger>
              <PopoverContent align="end" side="top" className="flex w-80 max-w-[calc(100vw-2rem)] flex-col gap-2">
                <form
                  className="flex flex-col gap-2"
                  onSubmit={(event) => {
                    event.preventDefault();
                    flagStuck(part.id, note);
                    setStuckOpen(false);
                    if (note.trim()) toast.success(s.stuckSent);
                  }}
                >
                  <label htmlFor="session-stuck" className="text-sm font-medium">
                    {s.stuckTitle}
                  </label>
                  <textarea id="session-stuck" value={note} onChange={(event) => setNote(event.target.value)} rows={3} placeholder={s.stuckPlaceholder} className="focus-visible:border-foreground/40 resize-none rounded-md border bg-transparent px-2.5 py-2 text-sm outline-none placeholder:text-muted-foreground/80" />
                  <div className="flex items-center gap-2">
                    <Button type="submit" size="sm" disabled={!note.trim()}>
                      {s.stuckSend}
                    </Button>
                    {part.stuck ? (
                      <Button type="button" size="sm" variant="ghost" onClick={() => { flagStuck(part.id, ""); setStuckOpen(false); }}>
                        {s.stuckClear}
                      </Button>
                    ) : null}
                  </div>
                </form>
              </PopoverContent>
            </Popover>
          ) : null}
          <Button size="sm" className="ml-auto sm:ml-1" onClick={() => open({ kind: "log", partId: session.partId ?? undefined, park: true })}>
            {s.park}
          </Button>
        </div>
      </div>
    </div>
  );
}
