"use client";

import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { QuickDialog } from "@/components/workspace/quick-dialog";
import { fill, messages } from "@/lib/messages";
import { parseSeconds, RACE_TIME_RANGE, REACTION_RANGE, secs, within } from "@/lib/race/format";
import { useSeason } from "@/lib/season/store";

const t = messages.screens.race.log;

/**
 * A run off the timing gate, logged in the time it takes to read the display: the version, the
 * time, the reaction if the gear timed it, who started, and a note for anything that went wrong.
 */
export function LogRun() {
  const season = useSeason((state) => state.season);
  const logRun = useSeason((state) => state.logRun);
  const people = season.members.filter((member) => member.role !== "teacher");
  // Whoever started last usually starts again, so they come up first.
  const lastStarter = season.trackRuns.find((run) => run.starterId !== null)?.starterId ?? "";
  const versionName = (id: string) => season.versions.find((version) => version.id === id)?.name ?? id;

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
        { key: "version", label: t.version, type: "select", options: season.versions.map((version) => ({ value: version.id, label: version.name })) },
        { key: "time", label: t.time, placeholder: t.timePlaceholder, required: true },
        { key: "reaction", label: t.reaction, placeholder: t.reactionPlaceholder },
        { key: "starter", label: t.starter, type: "select", options: [...people.map((member) => ({ value: member.id, label: member.name })), { value: "", label: t.nobody }], initial: lastStarter },
        { key: "note", label: t.note, placeholder: t.notePlaceholder },
      ]}
      submit={t.submit}
      onSubmit={(values) => {
        const time = parseSeconds(values.time ?? "");
        if (!within(time, RACE_TIME_RANGE)) return t.badTime;
        const reaction = parseSeconds(values.reaction ?? "");
        if (reaction !== null && !within(reaction, REACTION_RANGE)) return t.badReaction;
        logRun({ versionId: values.version!, timeS: time, reactionS: reaction, starterId: values.starter || null, note: values.note?.trim() ?? "" });
      }}
      success={(values) => fill(t.saved, { time: secs(parseSeconds(values.time ?? "") ?? Number.NaN), version: versionName(values.version ?? "") })}
    />
  );
}
