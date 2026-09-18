import { messages } from "@/lib/messages";

export type CommandName = "task" | "decision" | "version" | "done" | "assign" | "checkin" | "help";

export const COMMAND_NAMES: CommandName[] = ["task", "decision", "version", "done", "assign", "checkin", "help"];

export interface CommandSpec {
  name: CommandName;
  args: string;
  help: string;
}

/** Every command the composer knows, in the order the hint menu lists them. */
export const COMMANDS: CommandSpec[] = COMMAND_NAMES.map((name) => ({ name, ...messages.screens.chat.commands[name] }));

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

/** What running a command did, so the composer can answer without inventing a teammate. */
export type CommandResult = { kind: "sent" } | { kind: "notice"; text: string } | { kind: "error"; text: string } | { kind: "ui"; action: "checkin" } | { kind: "help" };
