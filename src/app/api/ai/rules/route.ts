import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { NextResponse } from "next/server";
import { z } from "zod";
import { MODEL } from "@/lib/ai/principles";
import { buildRulesPrompt, RulesAnswer } from "@/lib/ai/rules";
import { exampleRuleset } from "@/lib/spec/rulesets/example";

export const runtime = "nodejs";

/** What the screen may send. The ruleset is chosen here, never by the client. */
const Body = z.object({
  question: z.string().trim().min(3).max(500),
  versionName: z.string().trim().max(80),
  measurements: z.record(z.string().max(40), z.union([z.number(), z.boolean()]).optional()),
});

/**
 * Per-team daily budget (SPEC §9.1, item 5). Counted in memory per calling address, which resets
 * with the process: honest for a preview, and replaced by an ai_log count once teams are rows.
 */
const DAILY_LIMIT = 60;
const calls = new Map<string, { day: string; count: number }>();
function spend(key: string): boolean {
  const day = new Date().toISOString().slice(0, 10);
  const entry = calls.get(key);
  if (!entry || entry.day !== day) {
    calls.set(key, { day, count: 1 });
    return true;
  }
  if (entry.count >= DAILY_LIMIT) return false;
  entry.count += 1;
  return true;
}

/**
 * The race engineer answering a question about the rules (SPEC §9.2, A6). It sees the ruleset as
 * data, the car's numbers and the evaluator's verdict, and the question. Nothing else, ever.
 */
export async function POST(request: Request) {
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "bad request" }, { status: 400 });

  // Without a key the deterministic check on the screen still works; only questions need this.
  if (!process.env.ANTHROPIC_API_KEY) return NextResponse.json({ configured: false });

  const who = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (!spend(who)) return NextResponse.json({ configured: true, budget: true }, { status: 429 });

  const { system, user } = buildRulesPrompt(exampleRuleset, parsed.data);
  const client = new Anthropic();

  try {
    // Thinking is on by default on this model; medium effort is plenty for a lookup with citations.
    // The server-side fallback re-runs a declined request on another model inside the same call.
    const response = await client.beta.messages.parse({
      model: MODEL,
      max_tokens: 2000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      system: [{ type: "text", text: system, cache_control: { type: "ephemeral" } }],
      messages: [{ role: "user", content: user }],
      output_config: { effort: "medium", format: zodOutputFormat(RulesAnswer) },
    });

    if (response.stop_reason === "refusal" || !response.parsed_output) {
      return NextResponse.json({ configured: true, refused: true });
    }
    return NextResponse.json({
      configured: true,
      answer: response.parsed_output,
      model: response.model,
      usage: { in: response.usage.input_tokens, out: response.usage.output_tokens },
      // Our own summary of the prompt for the log, never the model's (SPEC §9.4).
      promptSummary: parsed.data.question.slice(0, 300),
    });
  } catch (error) {
    if (error instanceof Anthropic.RateLimitError) return NextResponse.json({ configured: true, budget: true }, { status: 429 });
    if (error instanceof Anthropic.APIError) return NextResponse.json({ configured: true, error: error.status ?? 500 }, { status: 502 });
    throw error;
  }
}
