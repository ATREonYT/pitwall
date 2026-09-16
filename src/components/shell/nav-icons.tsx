import {
  CalendarCheck,
  Car,
  ChartGantt,
  FolderOpen,
  MessageSquare,
  Settings2,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import type { NavKey } from "@/lib/nav";

export const NAV_ICONS: Record<NavKey, LucideIcon> = {
  today: CalendarCheck,
  plan: ChartGantt,
  car: Car,
  money: Wallet,
  portfolio: FolderOpen,
  chat: MessageSquare,
  team: Users,
  settings: Settings2,
};
