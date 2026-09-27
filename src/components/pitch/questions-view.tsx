"use client";

import { useMemo, useState } from "react";
import { Check, Pencil, Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { QuickDialog } from "@/components/workspace/quick-dialog";
import { EmptyRow, Row, Screen, Section } from "@/components/workspace/row";
import { Stat, StatStrip } from "@/components/workspace/stat";
import { Pill, Who } from "@/components/workspace/status";
import { fill, messages } from "@/lib/messages";
import { toPractise } from "@/lib/pitch/model";
import { memberById } from "@/lib/season/derive";
import { useSeason } from "@/lib/season/store";
import type { Interview, JudgeQuestion } from "@/lib/season/types";
import { whenText } from "@/lib/season/when";
import { isObserver } from "@/lib/season/roles";

const q = messages.screens.pitch.questions;
const INTERVIEWS: Interview[] = ["engineering", "enterprise", "management", "stand"];
const LEVELS = ["0", "1", "2", "3"] as const;
const TONES = { 0: "muted", 1: "warn", 2: "brand", 3: "ok" } as const;
const WEEK = 7 * 86_400_000;

/**
 * The judges' questions: one list per interview, each question with the person who answers it,
 * what a good answer covers and how sure they are. Practising is one press, so the list says what
 * to practise next rather than what the team already knows.
 */
export function QuestionsView() {
  const season = useSeason((state) => state.season);
  const addQuestionTemplate = useSeason((state) => state.addQuestionTemplate);
  const questions = season.questions;
  // Staleness only matters to the day, so the moment the screen opened is close enough.
  const [now] = useState(() => Date.now());
  const next = useMemo(() => toPractise(questions, now), [questions, now]);
  const solid = questions.filter((question) => question.confidence === 3).length;
  const thisWeek = questions.filter((question) => question.practisedAt !== null && now - question.practisedAt < WEEK).length;
  const unowned = questions.filter((question) => !question.ownerId).length;
  const have = new Set(questions.map((question) => question.question.trim().toLowerCase()));
  const templateLeft = messages.pitch.templates.questions.filter((entry) => !have.has(entry.question.toLowerCase())).length;

  return (
    <Screen>
      <StatStrip>
        <Stat label={q.solid} value={`${solid} / ${questions.length}`} tone={questions.length > 0 && solid === questions.length ? "ok" : "default"}>
          {unowned > 0 ? <span className="text-warn text-xs">{unowned === 1 ? q.unownedOne : fill(q.unowned, { count: unowned })}</span> : null}
        </Stat>
        <Stat label={q.thisWeek} value={String(thisWeek)} unit={`/ ${questions.length}`} />
      </StatStrip>

      {questions.length === 0 ? (
        <Section label={q.title} info={{ id: "questions", body: q.note, auto: true }}>
          <div className="flex flex-col items-start gap-2 px-2 py-3">
            <p className="text-muted-foreground text-sm text-pretty">{q.none}</p>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="outline" onClick={() => toast.success(fill(q.templateAdded, { count: addQuestionTemplate() }))}>
                {q.template}
              </Button>
              <QuestionDialog />
            </div>
          </div>
        </Section>
      ) : (
        <>
          <Section
            label={q.next}
            count={next.length}
            info={{
              id: "questions",
              auto: true,
              body: (
                <>
                  <p>{q.note}</p>
                  <p>{q.nextNote}</p>
                </>
              ),
            }}
          >
            {next.length === 0 ? <EmptyRow>{q.nextNone}</EmptyRow> : next.map((question) => <QuestionRow key={question.id} question={question} />)}
          </Section>
          {INTERVIEWS.map((interview) => {
            const list = questions.filter((question) => question.interview === interview);
            return (
              <Section key={interview} label={q.interviews[interview]} count={list.length} action={<QuestionDialog interview={interview} />}>
                {list.length === 0 ? <EmptyRow>{q.none}</EmptyRow> : list.map((question) => <QuestionRow key={question.id} question={question} />)}
              </Section>
            );
          })}
          {templateLeft > 0 ? (
            <div className="flex justify-end px-1">
              <Button size="xs" variant="ghost" onClick={() => toast.success(fill(q.templateAdded, { count: addQuestionTemplate() }))}>
                {q.template}
              </Button>
            </div>
          ) : null}
        </>
      )}
    </Screen>
  );
}

function QuestionRow({ question }: { question: JudgeQuestion }) {
  const season = useSeason((state) => state.season);
  const practiseQuestion = useSeason((state) => state.practiseQuestion);
  const owner = question.ownerId ? memberById(season, question.ownerId) : null;
  return (
    <Row
      wrap
      title={question.question}
      meta={[question.practisedAt ? fill(q.practised, { when: whenText(question.practisedAt).toLowerCase() }) : q.never, question.points].filter(Boolean).join(" · ")}
      trailing={
        <>
          {owner ? <Who name={owner.name} className="hidden sm:flex" /> : <Pill tone="warn">{messages.workspace.unassigned}</Pill>}
          <Pill tone={TONES[question.confidence]}>{q.confidence[String(question.confidence) as (typeof LEVELS)[number]]}</Pill>
          <Button
            size="icon"
            variant="ghost"
            className="size-7"
            aria-label={`${q.practiseNow}: ${question.question}`}
            onClick={() => {
              practiseQuestion(question.id);
              toast.success(q.practisedToast);
            }}
          >
            <Check className="size-3.5" />
          </Button>
          <QuestionDialog question={question} />
        </>
      }
    />
  );
}

/** Adds a question, or edits one: who answers it, what a good answer covers, how sure they are. */
function QuestionDialog({ question, interview }: { question?: JudgeQuestion; interview?: Interview }) {
  const season = useSeason((state) => state.season);
  const addQuestion = useSeason((state) => state.addQuestion);
  const updateQuestion = useSeason((state) => state.updateQuestion);
  const removeQuestion = useSeason((state) => state.removeQuestion);
  const d = q.dialog;
  const people = season.members.filter((member) => !isObserver(member.role));
  return (
    <QuickDialog
      trigger={
        question ? (
          <Button size="icon" variant="ghost" className="size-7" aria-label={`${d.editTitle}: ${question.question}`}>
            <Pencil className="size-3.5" />
          </Button>
        ) : (
          <Button size="xs" variant="ghost">
            <Plus />
            {q.add}
          </Button>
        )
      }
      title={question ? d.editTitle : d.title}
      fields={[
        { key: "question", label: d.question, placeholder: d.questionPlaceholder, required: true, initial: question?.question },
        { key: "interview", label: d.interview, type: "select", options: INTERVIEWS.map((entry) => ({ value: entry, label: q.interviews[entry] })), initial: question?.interview ?? interview },
        { key: "owner", label: d.owner, type: "select", options: [{ value: "", label: messages.workspace.unassigned }, ...people.map((member) => ({ value: member.id, label: member.name }))], initial: question?.ownerId ?? "" },
        { key: "points", label: d.points, placeholder: d.pointsPlaceholder, initial: question?.points },
        { key: "confidence", label: d.confidence, type: "select", options: LEVELS.map((level) => ({ value: level, label: q.confidence[level] })), initial: String(question?.confidence ?? 0) },
      ]}
      submit={question ? d.save : d.submit}
      onSubmit={(values) => {
        const input = { question: values.question!.trim(), interview: values.interview as Interview, ownerId: values.owner || null, points: values.points?.trim() ?? "", confidence: Number(values.confidence) as JudgeQuestion["confidence"] };
        if (question) updateQuestion(question.id, input);
        else addQuestion(input);
      }}
      success={question ? d.saved : d.added}
      secondary={question ? { label: d.remove, onClick: () => removeQuestion(question.id), success: d.removed } : undefined}
    />
  );
}
