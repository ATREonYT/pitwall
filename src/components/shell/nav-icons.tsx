import {
  Box,
  Briefcase,
  CalendarCheck,
  Car,
  ChartGantt,
  ClipboardCheck,
  FolderOpen,
  Hammer,
  Layers,
  Megaphone,
  MessageSquare,
  MoreHorizontal,
  Presentation,
  Settings2,
  Share2,
  Timer,
  Users,
  Wallet,
  Wind,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import type { AreaKey, NavKey, SectionKey } from "@/lib/nav";

export const NAV_ICONS: Record<NavKey, LucideIcon> = {
  today: CalendarCheck,
  plan: ChartGantt,
  car: Car,
  race: Timer,
  money: Wallet,
  marketing: Megaphone,
  pitch: Presentation,
  portfolio: FolderOpen,
  share: Share2,
  chat: MessageSquare,
  team: Users,
  settings: Settings2,
};

export const AREA_ICONS: Record<AreaKey, LucideIcon> = {
  today: CalendarCheck,
  plan: ChartGantt,
  engineering: Car,
  enterprise: Briefcase,
  more: MoreHorizontal,
};

export const SECTION_ICONS: Record<SectionKey, LucideIcon> = {
  build: Hammer,
  versions: Layers,
  aero: Wind,
  viewer: Box,
  spec: ClipboardCheck,
  workshop: Wrench,
  race: Timer,
  money: Wallet,
  marketing: Megaphone,
  pitch: Presentation,
  portfolio: FolderOpen,
  share: Share2,
};
