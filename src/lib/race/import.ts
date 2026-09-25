import { CARTRIDGE_RANGE, RACE_TIME_RANGE, REACTION_RANGE, within } from "@/lib/race/format";

export interface ImportedRun {
  timeS: number;
  reactionS: number | null;
  lane: string;
  note: string;
  /** The cartridge's mass in grams, when the file has a column for it. */
  cartridgeG?: number | null;
}

export interface ImportResult {
  runs: ImportedRun[];
  /** Lines that had something on them but no race time the gate could have given. */
  skipped: number;
}

/** The separator a file uses: tabs from a spreadsheet, semicolons where a comma is the decimal point, commas otherwise. */
function separatorOf(text: string): string {
  const sample = text.split(/\r?\n/).slice(0, 5).join("\n");
  const count = (char: string) => sample.split(char).length - 1;
  if (count("\t") > 0) return "\t";
  if (count(";") > 0) return ";";
  return ",";
}

/** Splits one line on the separator, keeping separators inside double quotes. */
function cells(line: string, separator: string): string[] {
  const out: string[] = [];
  let current = "";
  let quoted = false;
  for (let i = 0; i < line.length; i += 1) {
    const char = line[i]!;
    if (char === '"') {
      if (quoted && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else quoted = !quoted;
    } else if (char === separator && !quoted) {
      out.push(current.trim());
      current = "";
    } else current += char;
  }
  out.push(current.trim());
  return out;
}

/** A number as a timing gear or a spreadsheet writes it: "1.203", "1,203" where the separator allows, or "1.203 s". */
function numberOf(cell: string | undefined, separator: string): number | null {
  if (!cell) return null;
  let text = cell.replace(/\s*s(ec(onds?)?)?$/i, "").trim();
  if (separator !== "," && /^\d+,\d+$/.test(text)) text = text.replace(",", ".");
  if (!/^-?\d+(\.\d+)?$/.test(text)) return null;
  const value = Number(text);
  return Number.isFinite(value) ? value : null;
}

/**
 * Race runs from a timing file or a pasted column. A header row, when there is one, says which
 * column is which (time, reaction, lane, note and cartridge mass, in any order and wording the gear
 * uses); without one,
 * the first number with decimals on each line that could be a race time is the time. Anything that
 * is not a race time is skipped and counted, never guessed at.
 */
export function parseRunsCsv(text: string): ImportResult {
  const separator = separatorOf(text);
  const lines = text.split(/\r?\n/).map((line) => line.trim()).filter((line) => line.length > 0);
  if (lines.length === 0) return { runs: [], skipped: 0 };
  const head = cells(lines[0]!, separator).map((cell) => cell.toLowerCase());
  const find = (test: (name: string) => boolean) => head.findIndex(test);
  const reactionAt = find((name) => /react|^rt$|start/.test(name));
  const timeAt = find((name) => /time|secs?|elapsed|race/.test(name) && !/react|start|date|clock/.test(name));
  const laneAt = find((name) => /lane|track/.test(name));
  const noteAt = find((name) => /note|comment|remark/.test(name));
  const cartridgeAt = find((name) => /cartridge|canister|co2|gas/.test(name));
  const hasHeader = timeAt >= 0 || head.every((cell) => numberOf(cell, separator) === null);
  const body = hasHeader ? lines.slice(1) : lines;
  const runs: ImportedRun[] = [];
  let skipped = 0;
  for (const line of body) {
    const row = cells(line, separator);
    let time: number | null = null;
    if (timeAt >= 0) time = numberOf(row[timeAt], separator);
    else {
      for (const [index, cell] of row.entries()) {
        if (index === reactionAt || index === laneAt || index === noteAt || index === cartridgeAt) continue;
        // A gate writes times with decimals; a whole number on its own is a run or lane number.
        if (!/\d[.,]\d/.test(cell)) continue;
        const value = numberOf(cell, separator);
        if (value !== null && within(value, RACE_TIME_RANGE)) {
          time = value;
          break;
        }
      }
    }
    if (time === null || !within(time, RACE_TIME_RANGE)) {
      skipped += 1;
      continue;
    }
    const reaction = reactionAt >= 0 ? numberOf(row[reactionAt], separator) : null;
    const cartridge = cartridgeAt >= 0 ? numberOf((row[cartridgeAt] ?? "").replace(/\s*g$/i, ""), separator) : null;
    runs.push({
      timeS: Math.round(time * 1000) / 1000,
      reactionS: reaction !== null && within(reaction, REACTION_RANGE) ? Math.round(reaction * 1000) / 1000 : null,
      lane: laneAt >= 0 ? (row[laneAt] ?? "").slice(0, 20) : "",
      note: noteAt >= 0 ? (row[noteAt] ?? "").slice(0, 200) : "",
      ...(cartridgeAt >= 0 ? { cartridgeG: cartridge !== null && within(cartridge, CARTRIDGE_RANGE) ? Math.round(cartridge * 100) / 100 : null } : {}),
    });
  }
  return { runs, skipped };
}
