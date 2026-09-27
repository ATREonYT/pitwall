"use client";

import { useMemo, useState } from "react";
import { BookCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { InfoTip } from "@/components/workspace/info-tip";
import { Section } from "@/components/workspace/row";
import { Pill } from "@/components/workspace/status";
import { fill, messages } from "@/lib/messages";
import { dayLabel } from "@/lib/season/labels";
import { useSeason } from "@/lib/season/store";
import type { RuleOverride, Season } from "@/lib/season/types";
import { RULE_CLASSES, RULESETS } from "@/lib/spec/rulesets";
import { chosenRuleset, confirmationFor, overridesFor, teamRuleset } from "@/lib/spec/team";
import type { Rule, Ruleset } from "@/lib/spec/types";
import { rangeText } from "@/lib/spec/evaluate";
import { cn } from "@/lib/utils";

const t = messages.screens.car.spec.rules;
const d = t.dialog;
const sp = messages.spec;

/** Whether the signed-in person may change the team's rules: the rules decide everyone's check. */
export function canEditRules(season: Season): boolean {
  return season.members.find((member) => member.id === season.me)?.role === "manager";
}

/** A rule's limit and points in a line, for the sheet: "65 to 85 mm · 5 pts per mm per wheel · T3.2". */
export function ruleTerms(rule: Rule): string {
  const clause = rule.sourceClause;
  if (rule.kind === "boolean") {
    const points = rule.optional ? messages.screens.car.spec.optional : rule.penalty === null ? messages.screens.car.spec.notKnown : `${rule.penalty} ${messages.screens.car.spec.points}`;
    return [points, clause].filter(Boolean).join(" · ");
  }
  const range = rangeText(rule) || messages.screens.car.spec.noLimit;
  const perWheel = rule.perWheel ? ` ${messages.screens.car.spec.perWheel}` : "";
  const cap = rule.cap !== undefined ? `, ${fill(messages.screens.car.spec.capped, { cap: rule.cap })}` : "";
  const points = rule.penaltyPerUnit === null ? messages.screens.car.spec.notKnown : `${rule.penaltyPerUnit} ${messages.screens.car.spec.points}/${rule.unit}${perWheel}${cap}`;
  return [range, points, clause].filter(Boolean).join(" · ");
}

/**
 * The rule set the team races under, where its values come from, and whether anyone has checked
 * them against the team's own copy. A manager picks the set and types in the figures; everyone
 * sees which set their check runs against.
 */
export function RulesPanel() {
  const season = useSeason((state) => state.season);
  const setRuleset = useSeason((state) => state.setRuleset);
  const ruleset = teamRuleset(season);
  const chosen = chosenRuleset(season.rules, season.team.className);
  const confirmed = confirmationFor(season.rules, chosen.id);
  const changed = Object.keys(overridesFor(season.rules, chosen.id)).length;
  const editable = canEditRules(season);
  const who = confirmed ? (season.members.find((member) => member.id === confirmed.byId)?.name ?? "?") : "";

  return (
    <Section
      label={t.title}
      action={confirmed ? <Pill tone="ok">{t.checked}</Pill> : <Pill tone="warn">{t.unchecked}</Pill>}
    >
      <div className="flex flex-col gap-2.5 px-2 pt-1 pb-2">
        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor="rules-set" className="text-muted-foreground text-xs">
            {t.set}
          </label>
          <select
            id="rules-set"
            value={chosen.id}
            disabled={!editable}
            onChange={(event) => {
              setRuleset(event.target.value);
              toast.success(fill(t.switched, { set: RULESETS.find((entry) => entry.id === event.target.value)?.name ?? "" }));
            }}
            className="border-border/60 text-foreground focus-visible:border-brand h-8 max-w-full min-w-0 rounded-md border bg-transparent px-2 text-sm outline-none disabled:opacity-70"
          >
            {RULE_CLASSES.map((ruleClass) => (
              <optgroup key={ruleClass} label={sp.classes[ruleClass]}>
                {RULESETS.filter((entry) => entry.ruleClass === ruleClass).map((entry) => (
                  <option key={entry.id} value={entry.id}>
                    {entry.name}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
          {/* A new set is a new form: nothing typed against the last one carries over. */}
          <RulesDialog key={chosen.id} ruleset={ruleset} editable={editable} />
          <InfoTip id="ruleset-basis" title={chosen.name} label={fill(messages.workspace.tip.about, { topic: chosen.name })}>
            <p>{chosen.basis}</p>
          </InfoTip>
        </div>
        {confirmed ? (
          <p className="text-ok text-xs text-pretty">{fill(t.confirmedBy, { name: who, date: dayLabel(new Date(confirmed.at)), document: confirmed.document })}</p>
        ) : (
          <p className="text-warn text-xs text-pretty">{messages.screens.car.spec.ruleset}</p>
        )}
        {changed > 0 ? <p className="text-muted-foreground text-xs">{fill(t.changed, { count: changed })}</p> : null}
        {!editable ? <p className="text-muted-foreground text-xs">{t.managersOnly}</p> : null}
      </div>
    </Section>
  );
}

type Draft = Record<string, { min: string; max: string; penalty: string; clause: string; critical: boolean }>;

const text = (value: number | null | undefined) => (typeof value === "number" && Number.isFinite(value) ? String(value) : "");

function draftOf(ruleset: Ruleset): Draft {
  return Object.fromEntries(
    ruleset.rules.map((rule) => [
      rule.key,
      rule.kind === "numeric"
        ? { min: text(rule.min), max: text(rule.max), penalty: text(rule.penaltyPerUnit), clause: rule.sourceClause, critical: Boolean(rule.critical) }
        : { min: "", max: "", penalty: text(rule.penalty), clause: rule.sourceClause, critical: Boolean(rule.critical) },
    ]),
  );
}

/** Reads a typed figure: empty is "none", anything else must be a number. Undefined means it is not one. */
function parse(value: string): number | null | undefined {
  const trimmed = value.trim().replace(",", ".");
  if (trimmed === "") return null;
  const number = Number(trimmed);
  return Number.isFinite(number) && number >= 0 ? number : undefined;
}

/**
 * Every value in the chosen set, for the team to hold against its own copy of the rules: limits,
 * points and clauses, each one editable, with what was changed from the set marked. Saving and
 * confirming are separate, because checking is the point: a confirmed set names the copy it was
 * checked against, and changing any value afterwards clears it.
 */
function RulesDialog({ ruleset, editable }: { ruleset: Ruleset; editable: boolean }) {
  const season = useSeason((state) => state.season);
  const setRuleOverrides = useSeason((state) => state.setRuleOverrides);
  const confirmRules = useSeason((state) => state.confirmRules);
  const base = chosenRuleset(season.rules, season.team.className);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<Draft>(() => draftOf(ruleset));
  const [document, setDocument] = useState(() => confirmationFor(season.rules, base.id)?.document ?? "");
  const [error, setError] = useState<string | null>(null);
  const original = useMemo(() => draftOf(base), [base]);

  const entryFor = (key: string) => draft[key] ?? original[key]!;

  function patchFor(rule: Rule): RuleOverride | null | undefined {
    const entry = entryFor(rule.key);
    const was = original[rule.key]!;
    const patch: RuleOverride = {};
    for (const field of rule.kind === "numeric" ? (["min", "max", "penalty"] as const) : (["penalty"] as const)) {
      if (entry[field].trim() === was[field].trim()) continue;
      const value = parse(entry[field]);
      if (value === undefined) return undefined;
      patch[field] = value;
    }
    if (entry.clause.trim() !== was.clause.trim()) patch.clause = entry.clause.trim();
    if (entry.critical !== was.critical) patch.critical = entry.critical;
    return Object.keys(patch).length > 0 ? patch : null;
  }

  /** Every rule's figures against the set's own, as the store takes them, or what is wrong with them. */
  function changes(): Record<string, RuleOverride | null> | string {
    const out: Record<string, RuleOverride | null> = {};
    for (const rule of base.rules) {
      const patch = patchFor(rule);
      if (patch === undefined) return d.invalid;
      const entry = entryFor(rule.key);
      const min = parse(entry.min);
      const max = parse(entry.max);
      if (rule.kind === "numeric" && typeof min === "number" && typeof max === "number" && min > max) return fill(d.minOverMax, { rule: rule.label });
      out[rule.key] = patch;
    }
    return out;
  }

  function save(): boolean {
    const next = changes();
    if (typeof next === "string") {
      setError(next);
      return false;
    }
    const own = overridesFor(season.rules, base.id);
    // Only what differs from what is saved, so saving twice writes nothing the second time.
    const different = Object.fromEntries(Object.entries(next).filter(([key, value]) => JSON.stringify(value ?? null) !== JSON.stringify(own[key] ?? null)));
    if (Object.keys(different).length > 0) setRuleOverrides(different);
    setError(null);
    return true;
  }

  function reset(key: string) {
    setDraft((current) => ({ ...current, [key]: original[key]! }));
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) {
          setDraft(draftOf(ruleset));
          setDocument(confirmationFor(season.rules, base.id)?.document ?? "");
          setError(null);
        }
      }}
    >
      <DialogTrigger asChild>
        <Button size="xs" variant="outline">
          <BookCheck />
          {t.values}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{fill(d.title, { set: base.name })}</DialogTitle>
          <DialogDescription>{d.description}</DialogDescription>
        </DialogHeader>
        <div className="flex flex-col">
          {(["numeric", "boolean"] as const).map((kind) => (
            <div key={kind} className="flex flex-col">
              <span className="col-head px-1 pt-3 pb-1">{kind === "numeric" ? d.measured : d.declared}</span>
              {base.rules
                .filter((rule) => rule.kind === kind)
                .map((rule) => {
                  const entry = entryFor(rule.key);
                  const was = original[rule.key]!;
                  const edited = JSON.stringify(entry) !== JSON.stringify(was);
                  const set = (field: keyof Draft[string]) => (value: string | boolean) => setDraft((current) => ({ ...current, [rule.key]: { ...(current[rule.key] ?? original[rule.key]!), [field]: value } }));
                  return (
                    <div key={rule.key} className="border-hairline flex flex-col gap-2 border-b px-1 py-2.5 last:border-b-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-medium">{rule.label}</span>
                        <span className="text-muted-foreground text-xs">{sp.categories[rule.category]}</span>
                        {edited ? (
                          <>
                            <Pill tone="brand">{d.changed}</Pill>
                            <Button type="button" size="xs" variant="ghost" onClick={() => reset(rule.key)} disabled={!editable}>
                              {d.reset}
                            </Button>
                          </>
                        ) : null}
                      </div>
                      <div className={cn("grid gap-2", rule.kind === "numeric" ? "grid-cols-2 sm:grid-cols-[repeat(3,minmax(0,1fr))_minmax(0,1.2fr)]" : "grid-cols-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]")}>
                        {rule.kind === "numeric" ? (
                          <>
                            <Figure id={`${rule.key}-min`} label={`${d.min} (${rule.unit})`} value={entry.min} onChange={set("min")} disabled={!editable} />
                            <Figure id={`${rule.key}-max`} label={`${d.max} (${rule.unit})`} value={entry.max} onChange={set("max")} disabled={!editable} />
                          </>
                        ) : null}
                        <Figure id={`${rule.key}-points`} label={rule.kind === "numeric" ? fill(d.perUnit, { unit: rule.unit }) : d.points} value={entry.penalty} onChange={set("penalty")} disabled={!editable || (rule.kind === "boolean" && rule.optional === true)} />
                        <Figure id={`${rule.key}-clause`} label={d.clause} value={entry.clause} onChange={set("clause")} disabled={!editable} text />
                      </div>
                      <label className="text-muted-foreground flex items-center gap-2 text-xs" title={d.criticalHelp}>
                        <input type="checkbox" checked={entry.critical} onChange={(event) => set("critical")(event.target.checked)} disabled={!editable} className="accent-brand size-3.5" />
                        {d.critical}
                      </label>
                    </div>
                  );
                })}
            </div>
          ))}
        </div>
        <label className="flex flex-col gap-1 text-xs">
          <span className="col-head">{d.document}</span>
          <input
            value={document}
            onChange={(event) => {
              setDocument(event.target.value);
              setError(null);
            }}
            disabled={!editable}
            placeholder={d.documentPlaceholder}
            className="border-border/60 focus-visible:border-brand h-9 rounded-lg border bg-transparent px-2.5 text-sm outline-none"
          />
        </label>
        {error ? (
          <p role="alert" className="text-danger text-xs">
            {error}
          </p>
        ) : null}
        <DialogFooter className="gap-2">
          <DialogClose asChild>
            <Button type="button" variant="ghost" size="sm">
              {messages.workspace.quick.cancel}
            </Button>
          </DialogClose>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={!editable}
            onClick={() => {
              if (!save()) return;
              toast.success(fill(d.saved, { set: base.name }));
              setOpen(false);
            }}
          >
            {d.save}
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={!editable}
            onClick={() => {
              if (document.trim().length < 3) return setError(d.needDocument);
              if (!save()) return;
              confirmRules(document);
              toast.success(fill(d.confirmed, { document: document.trim() }));
              setOpen(false);
            }}
          >
            {d.confirm}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Figure({ id, label, value, onChange, disabled, text = false }: { id: string; label: string; value: string; onChange: (value: string) => void; disabled: boolean; text?: boolean }) {
  return (
    <label htmlFor={id} className="flex min-w-0 flex-col gap-1">
      <span className="text-muted-foreground text-[0.6875rem]">{label}</span>
      <input
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        disabled={disabled}
        inputMode={text ? "text" : "decimal"}
        className={cn("border-border/60 focus-visible:border-brand h-8 min-w-0 rounded-md border bg-transparent px-2 text-sm outline-none disabled:opacity-70", !text && "num text-right")}
      />
    </label>
  );
}
