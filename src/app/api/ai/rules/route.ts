import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { MODEL } from "@/lib/ai/principles";
import { buildRulesPrompt, RulesAnswer } from "@/lib/ai/rules";
import { rulesetById } from "@/lib/spec/rulesets";
import { normalizeTeamRules, resolveRuleset } from "@/lib/spec/team";
import type { Ruleset } from "@/lib/spec/types";
import { FREE_LIMITS, isPro, PRO_LIMITS } from "@/lib/billing/plans";
import { withUser } from "@/lib/db/client";
import { loadTeamPlan, logAi, questionsThisMonth } from "@/lib/db/queries/billing";
import { loadSingle } from "@/lib/db/queries/workspace";
import { getUser } from "@/lib/supabase/server";
import { getActiveTeam } from "@/lib/team";
import { isObserver } from "@/lib/season/roles";

export const runtime = "nodejs";

/**
 * What the screen may send. A signed-in team's rules are read from its own workspace here, never
 * taken from the client; the sample may name one of the rule sets we ship, and nothing else.
 */
const Body = z.object({
  question: z.string().trim().min(3).max(500),
  versionName: z.string().trim().max(80),
  measurements: z.record(z.string().max(40), z.union([z.number(), z.boolean()]).optional()),
  rulesetId: z.string().max(40).optional(),
});

/** The sample's rules when it names none: the ones its example team races under. */
const SAMPLE_RULESET = "final-2026";

/**
 * The sample workspace's budget (SPEC §9.1, item 5), counted in memory per calling address. A
 * signed-in team is counted from its AI log instead, month by month, against its plan.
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

  // A signed-in team asks against its own month: the free allowance, or Pro's, from the AI log.
  const asker = await getUser().catch(() => null);
  const active = asker ? await getActiveTeam(asker.id).catch(() => null) : null;
  let ruleset: Ruleset;
  if (asker && active) {
    // The teacher or mentor reads the log; asking is the team's own work.
    if (isObserver(active.role)) return NextResponse.json({ configured: true, readOnly: true }, { status: 403 });
    const [plan, used, stored] = await withUser(asker.id, async (tx) => [await loadTeamPlan(tx, active.team.id), await questionsThisMonth(tx, active.team.id), await loadSingle(tx, active.team.id, "rules")] as const);
    const limit = isPro(plan) ? PRO_LIMITS.questions : FREE_LIMITS.questions;
    if (used >= limit) return NextResponse.json({ configured: true, budget: true, used, limit }, { status: 429 });
    // The rules the team races under, with the figures it typed in from its own copy.
    ruleset = resolveRuleset(normalizeTeamRules(stored), active.team.class);
  } else {
    const who = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
    if (!spend(who)) return NextResponse.json({ configured: true, budget: true }, { status: 429 });
    ruleset = rulesetById(parsed.data.rulesetId) ?? rulesetById(SAMPLE_RULESET)!;
  }

  const { system, user } = buildRulesPrompt(ruleset, parsed.data);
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
    if (asker && active) {
      // Every answer a team gets goes in its AI log (SPEC §9.4), written as the person who asked.
      await withUser(asker.id, (tx) =>
        logAi(tx, {
          teamId: active.team.id,
          userId: asker.id,
          feature: "rules",
          model: response.model,
          promptSummary: parsed.data.question,
          inputHash: createHash("sha256").update(JSON.stringify(parsed.data)).digest("hex"),
          outputText: JSON.stringify(response.parsed_output),
          tokensIn: response.usage.input_tokens,
          tokensOut: response.usage.output_tokens,
        }),
      ).catch((error: unknown) => console.error("ai log failed", error instanceof Error ? error.message : ""));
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
