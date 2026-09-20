"use client";

import { useEffect } from "react";

/** Fields where Backspace means "delete a character" and must be left alone. */
function typing(target: EventTarget | null): boolean {
  const node = target as HTMLElement | null;
  if (!node) return false;
  if (node.isContentEditable) return true;
  const tag = node.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
}

/**
 * Backspace or Delete removes whatever is selected, the way it does everywhere else. It stays quiet
 * while somebody is typing, and while a dialog is open, so it can never eat a character or fire at
 * something the person cannot see.
 */
export function useDeleteKey(enabled: boolean, remove: () => void) {
  useEffect(() => {
    if (!enabled) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Backspace" && event.key !== "Delete") return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (typing(event.target)) return;
      if (document.querySelector("[role='dialog'],[data-state='open'][role='menu']")) return;
      event.preventDefault();
      remove();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [enabled, remove]);
}
