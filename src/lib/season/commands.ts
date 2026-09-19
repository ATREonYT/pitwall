import { messages } from "@/lib/messages";

export type CommandName = "task" | "decision" | "done" | "assign" | "due" | "block" | "who" | "find" | "version" | "checkin" | "help";
export type CommandGroup = "make" | "change" | "find" | "you";

/** The order the hint menu lists them in: make, change, find, you. */
export const COMMAND_NAMES: CommandName[] = ["task", "decision", "done", "assign", "due", "block", "who", "find", "version", "checkin", "help"];

export interface CommandSpec {
  name: CommandName;
  args: string;
  help: string;
  group: CommandGroup;
  /** A filled-in line, so the menu shows what a real one looks like rather than only its shape. */
  example: string;
}

export const COMMANDS: CommandSpec[] = COMMAND_NAMES.map((name) => ({ name, ...messages.screens.chat.commands[name] }) as CommandSpec);

const BY_NAME = new Map(COMMANDS.map((command) => [command.name, command]));

/** Split "/done FR-12" into its name and the rest. Returns null for ordinary messages. */
export function parseCommand(body: string): { name: string; rest: string } | null {
  const match = /^\/([a-z]+)\s*([\s\S]*)$/i.exec(body.trim());
  if (!match) return null;
  return { name: match[1]!.toLowerCase(), rest: match[2]!.trim() };
}

/** The commands whose name starts with what has been typed so far, for the hint menu. */
export function matchCommands(body: string): CommandSpec[] {
  const parsed = /^\/([a-z]*)$/i.exec(body.trim());
  if (!parsed) return [];
  const prefix = parsed[1]!.toLowerCase();
  return COMMANDS.filter((command) => command.name.startsWith(prefix));
}

/**
 * The command being written once its name is complete and the arguments are going in, so the
 * composer can keep saying what Enter will do instead of hiding the moment you press space.
 */
export function activeCommand(body: string): CommandSpec | null {
  const match = /^\/([a-z]+)\s/i.exec(body);
  if (!match) return null;
  return BY_NAME.get(match[1]!.toLowerCase() as CommandName) ?? null;
}

/** What running a command did, so the composer can answer without inventing a teammate. */
export type CommandResult =
  | { kind: "sent" }
  | { kind: "notice"; text: string }
  | { kind: "error"; text: string }
  | { kind: "ui"; action: "checkin" }
  | { kind: "help" }
  | { kind: "list"; title: string; items: { id: string; key: string; text: string }[] };

/** "tomorrow" / "week" / "3" as days from today, or null when it is none of those. */
export function parseWhen(word: string): number | null {
  const value = word.trim().toLowerCase();
  if (value === "today") return 0;
  if (value === "tomorrow") return 1;
  if (value === "week") return 7;
  const days = Number(value);
  return Number.isFinite(days) && value !== "" ? Math.round(days) : null;
}
