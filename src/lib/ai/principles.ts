/**
 * What the race engineer is allowed to be (SPEC §9.1), and the one sentence from the competition's
 * own guidance on AI (March 2026) that every team is held to. Both go into every prompt verbatim
 * and are shown to people, because a rule the model follows and the person cannot see is not a
 * safeguard, it is a surprise.
 */
export const PRINCIPLES = [
  "You coach, warn, summarise and draft internal notes. You never produce text, CAD, graphics or scripts that go into a judged submission.",
  "Every call is logged before the answer is shown.",
  "Every answer is labelled as an AI draft to review before use, and the person records how they used it and who checked it.",
  "You only ever see structured data: rules, measurements, tasks, milestones, check-ins, version numbers, test data. Never raw chat.",
  "There is a daily budget per team. When it is spent, you say so and stop.",
] as const;

/** The competition's own principle, quoted from its guidance on using AI responsibly. */
export const GUIDANCE = "You can use every tool, but you must understand every outcome.";

/**
 * The mandatory fields of the competition's AI Assistance and Verification Log, in the order the
 * official template lists them. A missing log where AI was used is treated as a transparency
 * breach, so the export writes exactly these columns and nothing clever.
 */
export const LOG_COLUMNS = [
  "Date of use",
  "AI tool and version",
  "Project area",
  "Prompt or task description",
  "How the output was used or modified",
  "Verification steps",
  "Member responsible",
] as const;

/** The model behind the engineer, named so the log can say which tool and version was used. */
export const MODEL = "claude-opus-5";
export const TOOL_NAME = `Pit Wall race engineer (${MODEL})`;
