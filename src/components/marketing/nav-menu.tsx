"use client";

import { ChevronDown } from "lucide-react";
import { createContext, useCallback, useContext, useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Passing the pointer over a trigger on the way somewhere else should not open it. */
const OPEN_DELAY_MS = 110;
/** Long enough to cross from the trigger into the panel, or to slip off an edge and come back. */
const CLOSE_DELAY_MS = 220;
/** A click this soon after a hover opened the menu is the same intent, not a request to close it. */
const HOVER_CLICK_GRACE_MS = 450;

interface BarApi {
  openId: string | null;
  /** True when the open menu replaced another one, so it appears without an entrance. */
  instant: boolean;
  open: (id: string) => void;
  closeIf: (id: string) => void;
  closeAll: () => void;
}

const Bar = createContext<BarApi | null>(null);

/**
 * A row of menus that open on hover. Only one is open at a time, and once one is open the next
 * opens the moment the pointer reaches it, without the delay or the entrance: the rule that makes a
 * row of tooltips feel fast, applied to a menu bar.
 */
export function MenuBar({ label, className, children }: { label: string; className?: string; children: ReactNode }) {
  const [openId, setOpenId] = useState<string | null>(null);
  const [instant, setInstant] = useState(false);
  const current = useRef<string | null>(null);
  const root = useRef<HTMLElement>(null);

  const open = useCallback((id: string) => {
    setInstant(current.current !== null && current.current !== id);
    current.current = id;
    setOpenId(id);
  }, []);
  const closeIf = useCallback((id: string) => {
    if (current.current !== id) return;
    current.current = null;
    setInstant(false);
    setOpenId(null);
  }, []);
  const closeAll = useCallback(() => {
    current.current = null;
    setInstant(false);
    setOpenId(null);
  }, []);

  useEffect(() => {
    if (!openId) return;
    const onDown = (event: PointerEvent) => {
      if (root.current && !root.current.contains(event.target as Node)) closeAll();
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeAll();
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [openId, closeAll]);

  const api = useMemo(() => ({ openId, instant, open, closeIf, closeAll }), [openId, instant, open, closeIf, closeAll]);
  return (
    <Bar.Provider value={api}>
      <nav ref={root} aria-label={label} className={className}>
        {children}
      </nav>
    </Bar.Provider>
  );
}

/**
 * One menu: a button and the panel under it. Hover opens it after a short intent delay and it
 * stays open while the pointer crosses into the panel; touch and keyboard open it on press
 * (Enter, Space or Arrow Down), Escape closes it and gives focus back to the button, and tabbing
 * out of it closes it. The panel scales out of its trigger, 150 ms on a strong ease-out.
 */
export function NavMenu({ label, align = "start", width, children }: { label: string; align?: "start" | "center"; width?: string; children: ReactNode }) {
  const bar = useContext(Bar);
  if (!bar) throw new Error("NavMenu must sit inside a MenuBar");
  const id = useId();
  const panelId = `${id}-panel`;
  const isOpen = bar.openId === id;
  const timer = useRef<number | undefined>(undefined);
  const hoverOpenedAt = useRef(0);
  const wrapper = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const schedule = (fn: () => void, ms: number) => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(fn, ms);
  };

  const onPointerEnter = (event: React.PointerEvent) => {
    if (event.pointerType === "touch") return;
    if (bar.openId !== null && bar.openId !== id) {
      window.clearTimeout(timer.current);
      bar.open(id);
      hoverOpenedAt.current = Date.now();
      return;
    }
    schedule(() => {
      bar.open(id);
      hoverOpenedAt.current = Date.now();
    }, isOpen ? 0 : OPEN_DELAY_MS);
  };

  const onPointerLeave = (event: React.PointerEvent) => {
    if (event.pointerType === "touch") return;
    schedule(() => bar.closeIf(id), CLOSE_DELAY_MS);
  };

  const onClick = () => {
    if (isOpen && Date.now() - hoverOpenedAt.current < HOVER_CLICK_GRACE_MS) return;
    if (isOpen) bar.closeIf(id);
    else bar.open(id);
  };

  const focusFirst = () => {
    window.requestAnimationFrame(() => wrapper.current?.querySelector<HTMLElement>("[data-menu-panel] a, [data-menu-panel] button")?.focus());
  };

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === "ArrowDown" && event.target === trigger.current) {
      event.preventDefault();
      bar.open(id);
      focusFirst();
    }
    if (event.key === "Escape" && isOpen) {
      event.stopPropagation();
      bar.closeIf(id);
      trigger.current?.focus();
    }
  };

  const onBlur = (event: React.FocusEvent) => {
    if (!wrapper.current?.contains(event.relatedTarget as Node | null)) bar.closeIf(id);
  };

  return (
    <div ref={wrapper} className="nav-menu" onPointerEnter={onPointerEnter} onPointerLeave={onPointerLeave} onKeyDown={onKeyDown} onBlur={onBlur}>
      <button ref={trigger} type="button" className="nav-menu-trigger" aria-expanded={isOpen} aria-controls={panelId} onClick={onClick} data-open={isOpen}>
        {label}
        <ChevronDown className="nav-menu-chevron" aria-hidden="true" />
      </button>
      <div
        id={panelId}
        data-menu-panel
        data-open={isOpen}
        data-instant={isOpen && bar.instant}
        className={cn("nav-menu-panel", align === "center" && "nav-menu-panel-center")}
        style={width ? { width } : undefined}
        onClick={(event) => {
          if ((event.target as HTMLElement).closest("a")) bar.closeAll();
        }}
      >
        <div className="nav-menu-card">{children}</div>
      </div>
    </div>
  );
}
