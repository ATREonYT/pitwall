"use client";

import { create } from "zustand";
import { gate, usageOf, type Gate } from "@/lib/billing/entitlements";
import { FREE_PLAN, type Feature, type TeamPlan } from "@/lib/billing/plans";
import { useSeason } from "@/lib/season/store";
import type { Role } from "@/lib/season/types";

/**
 * The team's plan in the browser. The signed-in app hands it over from the server (the team's row
 * in team_plans, which only the payment webhook writes); the sample workspace starts on Free and
 * has a switch to show Pro, which changes nothing but the screen.
 */
interface PlanStore {
  plan: TeamPlan;
  /** Race engineer questions the team asked this calendar month, from the AI-use log. */
  questions: number;
  /** The server has payment keys, so the buttons that buy and manage Pro can work. */
  billing: boolean;
  /** The signed-in person's role on the team, from the server; null in the sample workspace. */
  role: Role | null;
  /** The Pro dialog, which any locked feature can open. */
  dialog: boolean;
  load: (patch: Partial<Pick<PlanStore, "plan" | "questions" | "billing" | "role">>) => void;
  setDialog: (open: boolean) => void;
}

export const usePlan = create<PlanStore>((set) => ({
  plan: FREE_PLAN,
  questions: 0,
  billing: false,
  role: null,
  dialog: false,
  load: (patch) => set(patch),
  setDialog: (dialog) => set({ dialog }),
}));

/** Whether a feature is open to this team now, from its plan and its own data. */
export function useGate(feature: Feature): Gate {
  const plan = usePlan((state) => state.plan);
  const questions = usePlan((state) => state.questions);
  const versions = useSeason((state) => state.season.versions);
  const exports = useSeason((state) => state.season.exports);
  return gate(plan, feature, usageOf({ versions, exports }, questions));
}

/** The signed-in person's role: the server's word in the app, the sample's own in the preview. */
export function useMyRole(): Role | null {
  const server = usePlan((state) => state.role);
  const sample = useSeason((state) => state.season.members.find((member) => member.id === state.season.me)?.role ?? null);
  return server ?? sample;
}
