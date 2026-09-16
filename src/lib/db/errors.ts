/**
 * Postgres error codes we act on. Drizzle wraps driver errors in DrizzleQueryError with the
 * original PostgresError as `cause`, so look through the chain rather than at the top only.
 */
export const PG_NO_DATA_FOUND = "P0002";
export const PG_INSUFFICIENT_PRIVILEGE = "42501";
export const PG_UNIQUE_VIOLATION = "23505";

export function pgErrorCode(error: unknown): string | undefined {
  let current: unknown = error;
  for (let depth = 0; depth < 5 && typeof current === "object" && current !== null; depth++) {
    const { code, cause } = current as { code?: unknown; cause?: unknown };
    if (typeof code === "string") return code;
    current = cause;
  }
  return undefined;
}
