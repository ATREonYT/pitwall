/**
 * Season label for a date, e.g. "2026-27". Seasons are assumed to start in September,
 * matching a Northern-hemisphere school year. TODO(spec): confirm the start month per ruleset.
 */
export function defaultSeasonLabel(date: Date): string {
  const year = date.getUTCFullYear();
  const startYear = date.getUTCMonth() >= 8 ? year : year - 1;
  return `${startYear}-${String((startYear + 1) % 100).padStart(2, "0")}`;
}
