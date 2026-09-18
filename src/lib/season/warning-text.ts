import { fill, messages } from "@/lib/messages";
import type { Warning } from "@/lib/season/warnings";

const w = messages.workspace;

/** The sentence for a warning, with the plural word chosen here so en.json stays free of code. */
export function warningText(warning: Warning): string {
  const count = typeof warning.values.count === "number" ? warning.values.count : undefined;
  return fill(w.warningText[warning.kind], { ...warning.values, tasks: count === 1 ? w.taskOne : w.taskMany });
}
