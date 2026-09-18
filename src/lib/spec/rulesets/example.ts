import type { Ruleset } from "@/lib/spec/types";

/**
 * Values copied from SPEC §7.3 (World Finals 2026 Technical Regulations V1). UNVERIFIED: Alex
 * re-checks every number against the current PDF before release (open question O3).
 */
export const exampleRuleset: Ruleset = {
  id: "wf-2026-example",
  name: "World Finals 2026 (example)",
  unverified: true,
  rules: [
    { kind: "numeric", key: "mass_g", label: "Mass", unit: "g", min: 48.0, penaltyPerUnit: 10, rounding: "ceil_1", sourceClause: "T2.1" },
    { kind: "numeric", key: "width_mm", label: "Body width", unit: "mm", min: 65, max: 85, penaltyPerUnit: 5, rounding: "ceil_1", sourceClause: "T3.2" },
    { kind: "numeric", key: "height_mm", label: "Height", unit: "mm", max: 65, penaltyPerUnit: 5, rounding: "ceil_1", sourceClause: "T3.3" },
    { kind: "numeric", key: "wheelbase_mm", label: "Wheelbase", unit: "mm", min: 120, max: 140, penaltyPerUnit: 5, rounding: "ceil_1", sourceClause: "T5.1" },
    { kind: "numeric", key: "wheel_mm", label: "Wheel diameter", unit: "mm", min: 28, max: 32, penaltyPerUnit: 2.5, rounding: "ceil_1", sourceClause: "T5.3" },
    { kind: "numeric", key: "wing_mm", label: "Wing span", unit: "mm", min: 50, penaltyPerUnit: 2, rounding: "ceil_1", sourceClause: "T4.2" },
    { kind: "boolean", key: "virtual_cargo", label: "Virtual cargo fits", penalty: 25, sourceClause: "T6.1" },
    { kind: "boolean", key: "halo_unmodified", label: "Halo unmodified", penalty: 10, sourceClause: "T6.3" },
    { kind: "boolean", key: "logo_decal", label: "Logo decal applied", penalty: 5, sourceClause: "T8.1" },
    { kind: "boolean", key: "team_number", label: "Team number on both sides", penalty: 2, sourceClause: "T8.2" },
  ],
};
