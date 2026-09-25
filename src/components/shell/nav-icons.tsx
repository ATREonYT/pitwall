import {
  CalendarCheck,
  Car,
  ChartGantt,
  FolderOpen,
  Megaphone,
  MessageSquare,
  Presentation,
  Settings2,
  Timer,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import type { NavKey } from "@/lib/nav";

export const NAV_ICONS: Record<NavKey, LucideIcon> = {
  today: CalendarCheck,
  plan: ChartGantt,
  car: Car,
  race: Timer,
  money: Wallet,
  marketing: Megaphone,
  pitch: Presentation,
  portfolio: FolderOpen,
  chat: MessageSquare,
  team: Users,
  settings: Settings2,
};
