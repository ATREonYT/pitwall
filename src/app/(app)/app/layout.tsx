import type { ReactNode } from "react";
import { AppShell } from "@/components/shell/app-shell";

// TODO(T2): require a session here; unauthenticated /app/* redirects to /login and back (SPEC §4.1).
export default function AppLayout({ children }: { children: ReactNode }) {
  return <AppShell>{children}</AppShell>;
}
