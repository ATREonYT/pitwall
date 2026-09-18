"use client";

import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";

export interface DragState<C extends string> {
  id: string;
  from: C;
  over: C | null;
  x: number;
  y: number;
  offsetX: number;
  offsetY: number;
  width: number;
  height: number;
}

const THRESHOLD = 6;

/**
 * Pointer-driven drag between columns, no library (CLAUDE.md stack): a card starts dragging after
 * 6px of movement with a mouse or pen; with a finger it starts from the grip (`data-grip`) so the
 * list still scrolls. Columns declare themselves with `data-drop-column`. Escape cancels.
 */
export function useColumnDrag<C extends string>(onDrop: (id: string, to: C, from: C) => void) {
  const [drag, setDrag] = useState<DragState<C> | null>(null);
  const pending = useRef<{ id: string; from: C; startX: number; startY: number; el: HTMLElement; pointerId: number } | null>(null);
  const active = useRef<DragState<C> | null>(null);
  const suppressClick = useRef(false);

  const finish = useCallback(
    (drop: boolean) => {
      const state = active.current;
      if (state && drop && state.over && state.over !== state.from) onDrop(state.id, state.over, state.from);
      if (state) {
        // The browser fires a click right after this pointerup; swallow only that one.
        suppressClick.current = true;
        window.setTimeout(() => (suppressClick.current = false), 60);
      }
      active.current = null;
      pending.current = null;
      setDrag(null);
      document.body.style.userSelect = "";
      document.body.style.cursor = "";
    },
    [onDrop],
  );

  useEffect(() => {
    function onMove(event: PointerEvent) {
      const start = pending.current;
      if (!start) return;
      if (!active.current) {
        if (Math.hypot(event.clientX - start.startX, event.clientY - start.startY) < THRESHOLD) return;
        const rect = start.el.getBoundingClientRect();
        active.current = { id: start.id, from: start.from, over: start.from, x: event.clientX, y: event.clientY, offsetX: start.startX - rect.left, offsetY: start.startY - rect.top, width: rect.width, height: rect.height };
        document.body.style.userSelect = "none";
        document.body.style.cursor = "grabbing";
        try {
          start.el.setPointerCapture(start.pointerId);
        } catch {
          /* capture is best effort */
        }
      }
      const column = document.elementsFromPoint(event.clientX, event.clientY).find((node) => node instanceof HTMLElement && node.dataset.dropColumn) as HTMLElement | undefined;
      active.current = { ...active.current, x: event.clientX, y: event.clientY, over: (column?.dataset.dropColumn as C | undefined) ?? null };
      setDrag(active.current);
      event.preventDefault();
    }
    function onUp() {
      if (active.current) finish(true);
      else pending.current = null;
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape" && active.current) finish(false);
    }
    window.addEventListener("pointermove", onMove, { passive: false });
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      window.removeEventListener("keydown", onKey);
    };
  }, [finish]);

  /** Spread onto a card. `column` is where it lives now. */
  function handle(id: string, column: C) {
    return {
      onPointerDown: (event: ReactPointerEvent<HTMLElement>) => {
        if (event.button !== 0) return;
        const target = event.target as HTMLElement;
        if (target.closest("a, button, input, textarea, select, [data-no-drag]")) return;
        if (event.pointerType === "touch" && !target.closest("[data-grip]")) return;
        pending.current = { id, from: column, startX: event.clientX, startY: event.clientY, el: event.currentTarget, pointerId: event.pointerId };
      },
      onClickCapture: (event: ReactPointerEvent<HTMLElement> | React.MouseEvent<HTMLElement>) => {
        if (suppressClick.current) {
          suppressClick.current = false;
          event.preventDefault();
          event.stopPropagation();
        }
      },
    };
  }

  return { drag, handle };
}

/** The floating copy that follows the pointer while dragging. */
export function DragGhost<C extends string>({ drag, children }: { drag: DragState<C> | null; children: ReactNode }) {
  if (!drag) return null;
  return (
    <div className="bg-card pointer-events-none fixed z-50 rounded-sm border shadow-none ring-1 ring-brand/60" style={{ left: drag.x - drag.offsetX, top: drag.y - drag.offsetY, width: drag.width }} aria-hidden="true">
      {children}
    </div>
  );
}
