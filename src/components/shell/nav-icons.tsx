import {
  CalendarCheck,
  Car,
  ChartGantt,
  FolderOpen,
  Megaphone,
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
  marketing: Megaphone,
  portfolio: FolderOpen,
  chat: MessageSquare,
  team: Users,
  settings: Settings2,
};
