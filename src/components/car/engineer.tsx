"use client";

import { Bot, ClipboardCheck, Send, ShieldCheck } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/workspace/callout";
import { Section } from "@/components/workspace/row";
import { Pill } from "@/components/workspace/status";
import { useAiLog } from "@/lib/ai/log";
import { ProNote } from "@/components/billing/pro-note";
import { gate } from "@/lib/billing/entitlements";
import { usePlan } from "@/lib/billing/store";
import { GUIDANCE, PRINCIPLES, TOOL_NAME } from "@/lib/ai/principles";
import { explain, type RulesAnswer } from "@/lib/ai/rules";
import { fill, messages } from "@/lib/messages";
import { useSeason } from "@/lib/season/store";
import type { Measurements } from "@/lib/spec/evaluate";
import type { Evaluation, Ruleset } from "@/lib/spec/types";
import { cn } from "@/lib/utils";
import { useSearchParams } from "@/lib/workspace-navigation";

const t = messages.screens.car.engineer;
const NOTICE_KEY = "pitwall.ai-notice";

type Reply =
  | { kind: "answer"; answer: RulesAnswer; logId: string; model: string }
  | { kind: "notConfigured" }
  | { kind: "refused" }
  | { kind: "budget" }
  | { kind: "failed" };

/**
 * The race engineer on the rules (SPEC §9.2, A6). The check needs no model: it is the evaluator's
 * verdict said in words, with the clause, the points and the fix. The questions do need one, and
 * every answer is logged and labelled before it is shown, because that is what the competition's
 * own guidance requires of the team, not just of us.
 */
export function Engineer({ ruleset, values, evaluation, versionName }: { ruleset: Ruleset; values: Measurements; evaluation: Evaluation; versionName: string }) {
  const season = useSeason((state) => state.season);
  const addLog = useAiLog((state) => state.add);
  const updateLog = useAiLog((state) => state.update);
  const hydrate = useAiLog((state) => state.hydrate);
  const ready = useAiLog((state) => state.ready);
  const entries = useAiLog((state) => state.entries);
  const plan = usePlan((state) => state.plan);
  const serverQuestions = usePlan((state) => state.questions);
  const loadPlan = usePlan((state) => state.load);
  useEffect(() => {
    if (!ready) hydrate();
  }, [ready, hydrate]);
  // The month's questions, counted off the AI-use log the team keeps anyway.
  const month = new Date().toISOString().slice(0, 7);
  // A signed-in team's count comes from the server's log; the sample's from this browser's.
  const asked = Math.max(serverQuestions, entries.filter((entry) => entry.when.startsWith(month)).length);
  const allowance = gate(plan, "engineer", { versions: 0, packs: 0, questions: asked });

  const { findings, unmeasured, unset } = useMemo(() => explain(ruleset, evaluation), [ruleset, evaluation]);
  const priced = findings.filter((finding) => finding.priced);
  const points = priced.reduce((sum, finding) => sum + finding.points, 0);
  const unpriced = findings.length - priced.length;
  // A question asked from Today arrives in the address, typed in and waiting, never sent for them.
  const prefill = useSearchParams().get("ask")?.slice(0, 500) ?? "";
  const [question, setQuestion] = useState(prefill);
  const box = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (!prefill) return;
    box.current?.scrollIntoView({ block: "center" });
    box.current?.focus({ preventScroll: true });
  }, [prefill]);
  const [busy, setBusy] = useState(false);
  const [reply, setReply] = useState<Reply | null>(null);
  const [noticeSeen, setNoticeSeen] = useState(true);
  useEffect(() => {
    try {
      setNoticeSeen(window.localStorage.getItem(NOTICE_KEY) === "1");
    } catch {
      setNoticeSeen(false);
    }
  }, []);

  async function ask() {
    const text = question.trim();
    if (text.length < 3 || busy || !allowance.open) return;
    setBusy(true);
    setReply(null);
    try {
      const response = await fetch("/api/ai/rules", {
        method: "POST",
        headers: { "content-type": "application/json" },
        // The sample names its rule set; a signed-in team's is read from its workspace on the server.
        body: JSON.stringify({ question: text, versionName, measurements: values, rulesetId: ruleset.id }),
      });
      const data = (await response.json().catch(() => ({}))) as { configured?: boolean; refused?: boolean; budget?: boolean; answer?: RulesAnswer; model?: string; promptSummary?: string };
      if (data.configured === false) return setReply({ kind: "notConfigured" });
      if (response.status === 429 || data.budget) return setReply({ kind: "budget" });
      if (data.refused || !data.answer) return setReply({ kind: data.refused ? "refused" : "failed" });
      // Logged before it is shown (SPEC §9.1, item 2). Our summary of the prompt, never the model's.
      const logId = addLog({ tool: data.model ? `SubOne race engineer (${data.model})` : TOOL_NAME, area: t.area, prompt: data.promptSummary ?? text.slice(0, 300), output: data.answer.answer, used: "", usedNote: "", verified: "", memberId: season.me });
      setReply({ kind: "answer", answer: data.answer, logId, model: data.model ?? "" });
      // The server counted it too; the allowance on screen moves with it.
      loadPlan({ questions: serverQuestions + 1 });
    } catch {
      setReply({ kind: "failed" });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-(--screen-gap)">
      <Section
        label={t.checkTitle}
        action={
          <span className={cn("num text-[0.6875rem]", findings.length === 0 ? "text-ok" : "text-danger")}>
            {findings.length === 0 ? "" : unpriced > 0 ? fill(t.failingSome, { count: findings.length, points, unpriced }) : fill(findings.length === 1 ? t.failingOne : t.failing, { count: findings.length, points })}
          </span>
        }
      >
        {findings.length === 0 && unmeasured.length === 0 && unset.length === 0 ? (
          <p className="text-ok flex items-center gap-2 px-2 py-3 text-sm">
            <ShieldCheck className="size-4 shrink-0" aria-hidden="true" />
            {t.clean}
          </p>
        ) : (
          <ul className="flex flex-col">
            {findings.map((finding) => (
              <li key={finding.key} className="row-item border-hairline flex flex-col gap-0.5 border-b px-2 py-2.5 last:border-b-0">
                <div className="flex items-center gap-2">
                  <span className="row-title">{finding.problem}</span>
                  <span className={cn("num ml-auto shrink-0 text-[0.6875rem]", finding.priced ? "text-danger" : "text-warn")}>
                    {finding.priced ? fill(finding.clause ? t.pointsUnder : t.pointsNoClause, { points: finding.points, clause: finding.clause }) : finding.clause ? fill(t.unpriced, { clause: finding.clause }) : t.unpricedNoClause}
                  </span>
                </div>
                <span className="text-muted-foreground text-xs">{finding.fix}</span>
              </li>
            ))}
            {unmeasured.some((rule) => rule.kind === "numeric") ? (
              <li className="text-warn px-2 py-2.5 text-xs">{fill(t.unmeasured, { list: unmeasured.filter((rule) => rule.kind === "numeric").map((rule) => rule.label.toLowerCase()).join(", ") })}</li>
            ) : null}
            {unmeasured.some((rule) => rule.kind === "boolean") ? (
              <li className="text-muted-foreground px-2 py-2.5 text-xs">{fill(t.undeclared, { list: unmeasured.filter((rule) => rule.kind === "boolean").map((rule) => rule.label.toLowerCase()).join(", ") })}</li>
            ) : null}
            {unset.length > 0 ? <li className="text-muted-foreground px-2 py-2.5 text-xs">{fill(t.unset, { list: unset.map((rule) => rule.label.toLowerCase()).join(", ") })}</li> : null}
          </ul>
        )}
      </Section>

      <Section label={t.askTitle}>
        <div className="flex flex-col gap-3 px-2 py-2">
          <p className="text-muted-foreground text-xs">{t.askNote}</p>
          {!noticeSeen ? (
            <Callout tone="brand">
              <div className="flex flex-col gap-2">
                <strong className="text-sm">{t.firstUse.title}</strong>
                <span className="text-xs leading-relaxed">{t.firstUse.body}</span>
                <Button
                  size="xs"
                  variant="outline"
                  className="self-start"
                  onClick={() => {
                    try {
                      window.localStorage.setItem(NOTICE_KEY, "1");
                    } catch {
                      // Then the notice shows again next time, which is no harm.
                    }
                    setNoticeSeen(true);
                  }}
                >
                  {t.firstUse.ok}
                </Button>
              </div>
            </Callout>
          ) : null}
          {allowance.open ? null : <ProNote feature="engineer" />}
          {allowance.open && allowance.left !== null && allowance.left <= 3 ? <span className="text-muted-foreground text-xs">{fill(t.left, { count: allowance.left })}</span> : null}
          <form
            className={cn("flex items-center gap-2", !allowance.open && "hidden")}
            onSubmit={(event) => {
              event.preventDefault();
              void ask();
            }}
          >
            <input ref={box} value={question} onChange={(event) => setQuestion(event.target.value)} placeholder={t.placeholder} aria-label={t.askTitle} maxLength={500} className="border-border/60 focus-visible:border-brand h-9 min-w-0 flex-1 rounded-lg border bg-transparent px-3 text-sm outline-none placeholder:text-muted-foreground/60" />
            <Button type="submit" size="sm" disabled={busy || question.trim().length < 3}>
              <Send />
              {busy ? t.asking : t.ask}
            </Button>
          </form>

          {reply?.kind === "notConfigured" ? <Callout tone="warn">{t.notConfigured}</Callout> : null}
          {reply?.kind === "budget" ? <Callout tone="warn">{t.budget}</Callout> : null}
          {reply?.kind === "refused" ? <Callout tone="warn">{t.refused}</Callout> : null}
          {reply?.kind === "failed" ? <Callout tone="danger">{t.failed}</Callout> : null}
          {reply?.kind === "answer" ? <Answer reply={reply} onRecord={(patch) => { updateLog(reply.logId, patch); toast.success(t.howUsed.saved); }} members={season.members.filter((member) => member.role !== "teacher")} me={season.me} /> : null}

          <details className="text-muted-foreground text-xs">
            <summary className="hover:text-foreground cursor-pointer">{t.principles}</summary>
            <ol className="mt-2 flex list-decimal flex-col gap-1 pl-5 leading-relaxed">
              {PRINCIPLES.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ol>
            <p className="mt-2 leading-relaxed">
              <span className="col-head">{t.guidance}</span> <q>{GUIDANCE}</q>
            </p>
          </details>
        </div>
      </Section>
    </div>
  );
}

function Answer({ reply, onRecord, members, me }: { reply: Extract<Reply, { kind: "answer" }>; onRecord: (patch: { used: "as_is" | "edited" | "discarded"; usedNote: string; verified: string; memberId: string | null }) => void; members: { id: string; name: string }[]; me: string }) {
  const [used, setUsed] = useState<"" | "as_is" | "edited" | "discarded">("");
  const [verified, setVerified] = useState("");
  const [memberId, setMemberId] = useState<string | null>(me);
  const [recorded, setRecorded] = useState(false);
  const { answer } = reply;
  return (
    <div className="border-border/50 bg-panel flex flex-col gap-3 rounded-xl border px-3.5 py-3">
      <div className="flex items-center gap-2">
        <Bot className="text-brand size-4 shrink-0" aria-hidden="true" />
        <Pill tone="brand">{t.draft}</Pill>
        {!answer.grounded ? <Pill tone="warn">{t.notInRules}</Pill> : null}
      </div>
      <p className="text-sm leading-relaxed">{answer.answer}</p>
      {answer.clauses.length > 0 ? (
        <p className="text-muted-foreground text-xs">
          <span className="col-head">{t.clauses}</span>{" "}
          {answer.clauses.map((clause) => (
            <span key={`${clause.clause}-${clause.ruleKey ?? ""}`} className="num mr-2">
              {clause.clause}
            </span>
          ))}
        </p>
      ) : null}
      {answer.suggestion ? (
        <p className="text-xs">
          <span className="col-head">{t.suggestion}</span> {answer.suggestion}
        </p>
      ) : null}

      {/* The log row exists already; this is the person finishing it, which is theirs to do. */}
      <div className="border-hairline flex flex-col gap-2 border-t pt-3">
        <span className="section-title flex items-center gap-1.5 text-[0.8125rem]">
          <ClipboardCheck className="size-3.5" aria-hidden="true" />
          {t.howUsed.title}
        </span>
        <div className="flex flex-wrap gap-1.5">
          {(["as_is", "edited", "discarded"] as const).map((option) => (
            <button key={option} type="button" onClick={() => setUsed(option)} aria-pressed={used === option} className={cn("h-7 rounded-full border px-2.5 text-xs transition-colors", used === option ? "border-brand/70 bg-brand/10 text-foreground" : "border-border/60 text-muted-foreground hover:text-foreground")}>
              {t.howUsed[option]}
            </button>
          ))}
        </div>
        <label className="flex flex-col gap-1 text-[0.6875rem]">
          <span className="col-head">{t.howUsed.verified}</span>
          <input value={verified} onChange={(event) => setVerified(event.target.value)} placeholder={t.howUsed.verifiedPlaceholder} className="border-border/60 focus-visible:border-brand h-8 rounded-lg border bg-transparent px-2.5 text-xs outline-none placeholder:text-muted-foreground/60" />
        </label>
        <label className="flex items-center gap-2 text-[0.6875rem]">
          <span className="col-head shrink-0">{t.howUsed.checkedBy}</span>
          <select value={memberId ?? ""} onChange={(event) => setMemberId(event.target.value || null)} className="border-border/60 bg-panel h-8 flex-1 rounded-lg border px-2 text-xs outline-none focus-visible:border-brand">
            {members.map((member) => (
              <option key={member.id} value={member.id}>
                {member.name}
              </option>
            ))}
          </select>
        </label>
        <div className="flex items-center gap-2">
          <Button size="xs" disabled={!used || recorded} onClick={() => { if (!used) return; onRecord({ used, usedNote: "", verified, memberId }); setRecorded(true); }}>
            {t.howUsed.save}
          </Button>
          {recorded ? <span className="text-ok text-xs">{t.howUsed.saved}</span> : <span className="text-muted-foreground text-xs">{fill(t.logged, { area: t.area })}</span>}
        </div>
      </div>
    </div>
  );
}
