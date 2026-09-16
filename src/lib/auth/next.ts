export const DEFAULT_NEXT = "/app/today";

/**
 * Only ever redirect to a path on this site. Anything absolute, protocol-relative or
 * otherwise odd falls back to Today, so a crafted link cannot bounce a user elsewhere.
 */
export function safeNext(value: string | null | undefined): string {
  if (!value) return DEFAULT_NEXT;
  if (!value.startsWith("/") || value.startsWith("//") || value.includes("\\") || value.includes("\n")) {
    return DEFAULT_NEXT;
  }
  return value;
}
