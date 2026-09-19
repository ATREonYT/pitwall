"use client";

import { useEffect } from "react";
import { accentByKey } from "@/lib/team/accents";
import { useIdentity } from "@/lib/team/identity";

/**
 * Paints the team's own colour over the brand tokens and sets the row density. It runs after the
 * first paint, so the server and the browser agree on the markup and the team's colour arrives a
 * frame later rather than as a flash of the wrong one.
 */
export function TeamTheme() {
  const hydrate = useIdentity((state) => state.hydrate);
  const accentKey = useIdentity((state) => state.accent);
  const density = useIdentity((state) => state.density);
  const ready = useIdentity((state) => state.ready);

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  useEffect(() => {
    if (!ready) return;
    const accent = accentByKey(accentKey);
    const root = document.documentElement;
    root.style.setProperty("--brand", accent.fill);
    root.style.setProperty("--brand-foreground", accent.text);
    root.style.setProperty("--primary", accent.fill);
    root.style.setProperty("--primary-foreground", accent.ink);
    root.style.setProperty("--ring", accent.fill);
    root.style.setProperty("--signal", accent.signal);
    root.style.setProperty("--ribbon-2", accent.fill);
    root.style.setProperty("--ribbon-3", accent.signal);
    root.dataset.accent = accent.key;
    return () => {
      ["--brand", "--brand-foreground", "--primary", "--primary-foreground", "--ring", "--signal", "--ribbon-2", "--ribbon-3"].forEach(key => root.style.removeProperty(key));
      delete root.dataset.accent;
    };
  }, [accentKey, ready]);

  useEffect(() => {
    if (!ready) return;
    document.documentElement.dataset.density = density;
    return () => { delete document.documentElement.dataset.density; };
  }, [density, ready]);

  return null;
}
