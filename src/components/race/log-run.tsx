"use client";

import { Plus } from "lucide-react";
import { runningVersion, useTodaysTrackDay } from "@/components/race/track-days";
import { Button } from "@/components/ui/button";
import { QuickDialog } from "@/components/workspace/quick-dialog";
import { fill, messages } from "@/lib/messages";
import { CARTRIDGE_RANGE, parseSeconds, RACE_TIME_RANGE, REACTION_RANGE, secs, within } from "@/lib/race/format";
import { useSeason } from "@/lib/season/store";
import { carName } from "@/lib/car/names";
import { isObserver } from "@/lib/season/roles";

const t = messages.screens.race.log;

/**
 * A run off the timing gate, logged in the time it takes to read the display: the version, the
 * time, the reaction if the gear timed it, who started, and a note for anything that went wrong.
 * On a track day it goes against the day, with the lane and the car when the team races two.
 */
export function LogRun() {
  const season = useSeason((state) => state.season);
  const logRun = useSeason((state) => state.logRun);
  const people = season.members.filter((member) => !isObserver(member.role));
  // Whoever started last usually starts again, so they come up first.
  const lastStarter = season.trackRuns.find((run) => run.starterId !== null)?.starterId ?? "";
  const versionName = (id: string) => season.versions.find((version) => version.id === id)?.name ?? id;
  const today = useTodaysTrackDay();
  const lastRun = season.trackRuns[0];
  const racing = season.cars.filter((car) => car.status !== "retired");

  return (
    <QuickDialog
      trigger={
        <Button size="sm">
          <Plus />
          {t.button}
        </Button>
      }
      title={t.title}
      description={t.description}
      fields={[
        { key: "version", label: t.version, type: "select", options: season.versions.map((version) => ({ value: version.id, label: version.name })), initial: runningVersion(season) },
        { key: "time", label: t.time, placeholder: t.timePlaceholder, required: true },
        { key: "reaction", label: t.reaction, placeholder: t.reactionPlaceholder },
        { key: "starter", label: t.starter, type: "select", options: [...people.map((member) => ({ value: member.id, label: member.name })), { value: "", label: t.nobody }], initial: lastStarter },
        { key: "lane", label: t.lane, placeholder: t.lanePlaceholder, initial: lastRun?.lane ?? "" },
        ...(racing.length > 0 ? [{ key: "car", label: t.car, type: "select" as const, options: [...racing.map((car) => ({ value: car.id, label: carName(car.label) })), { value: "", label: t.none }], initial: lastRun?.carId ?? racing[0]!.id }] : []),
        { key: "cartridge", label: t.cartridge, placeholder: t.cartridgePlaceholder },
        { key: "note", label: t.note, placeholder: t.notePlaceholder },
      ]}
      submit={t.submit}
      onSubmit={(values) => {
        const time = parseSeconds(values.time ?? "");
        if (!within(time, RACE_TIME_RANGE)) return t.badTime;
        const reaction = parseSeconds(values.reaction ?? "");
        if (reaction !== null && !within(reaction, REACTION_RANGE)) return t.badReaction;
        const cartridge = values.cartridge?.trim() ? Number(values.cartridge.trim().replace(",", ".")) : null;
        if (cartridge !== null && !within(cartridge, CARTRIDGE_RANGE)) return t.badCartridge;
        logRun({ versionId: values.version!, timeS: time, reactionS: reaction, starterId: values.starter || null, note: values.note?.trim() ?? "", sessionId: today?.id ?? null, lane: values.lane?.trim() ?? "", carId: values.car || null, cartridgeG: cartridge });
      }}
      success={(values) => fill(t.saved, { time: secs(parseSeconds(values.time ?? "") ?? Number.NaN), version: versionName(values.version ?? "") })}
    />
  );
}
