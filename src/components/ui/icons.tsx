import type { ReactElement, SVGProps } from "react";
import type { NavKey } from "@/lib/nav";

export type IconProps = SVGProps<SVGSVGElement>;

/** 20px stroke icons drawn by hand; decorative, so always aria-hidden. Pair with visible or sr-only text. */
function Svg(props: IconProps) {
  return (
    <svg
      viewBox="0 0 20 20"
      width={20}
      height={20}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    />
  );
}

export function IconToday(props: IconProps) {
  return (
    <Svg {...props}>
      <rect x="3" y="4" width="14" height="13" rx="1" />
      <path d="M3 8h14" />
      <path d="M7 12.5l2 2 4-4" />
    </Svg>
  );
}

export function IconPlan(props: IconProps) {
  return (
    <Svg {...props}>
      <rect x="3" y="4" width="8" height="3" />
      <rect x="6" y="8.5" width="9" height="3" />
      <rect x="9" y="13" width="8" height="3" />
    </Svg>
  );
}

export function IconCar(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M2.5 12.5h15" />
      <path d="M4.5 12.5l2-4h5l3.5 4" />
      <circle cx="6.5" cy="14.5" r="1.5" />
      <circle cx="13.5" cy="14.5" r="1.5" />
    </Svg>
  );
}

export function IconMoney(props: IconProps) {
  return (
    <Svg {...props}>
      <rect x="2.5" y="5" width="15" height="10" rx="1" />
      <circle cx="10" cy="10" r="2.5" />
    </Svg>
  );
}

export function IconPortfolio(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M5 3h7l4 4v10H5z" />
      <path d="M12 3v4h4" />
    </Svg>
  );
}

export function IconChat(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M3 4h14v9H8l-4 3v-3H3z" />
    </Svg>
  );
}

export function IconTeam(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="7.5" cy="7" r="2.5" />
      <circle cx="13.5" cy="8" r="2" />
      <path d="M3 16c0-2.5 2-4.5 4.5-4.5S12 13.5 12 16" />
      <path d="M13 16c0-2 1-3.5 2.5-3.5S18 14 18 16" />
    </Svg>
  );
}

export function IconSettings(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M3 6h14M3 10h14M3 14h14" />
      <circle cx="7" cy="6" r="1.5" fill="currentColor" />
      <circle cx="13" cy="10" r="1.5" fill="currentColor" />
      <circle cx="9" cy="14" r="1.5" fill="currentColor" />
    </Svg>
  );
}

export function IconMore(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="4.5" cy="10" r="1.25" fill="currentColor" stroke="none" />
      <circle cx="10" cy="10" r="1.25" fill="currentColor" stroke="none" />
      <circle cx="15.5" cy="10" r="1.25" fill="currentColor" stroke="none" />
    </Svg>
  );
}

export function IconChevronLeft(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M12 5l-5 5 5 5" />
    </Svg>
  );
}

export function IconChevronRight(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M8 5l5 5-5 5" />
    </Svg>
  );
}

export function IconClose(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M5 5l10 10M15 5L5 15" />
    </Svg>
  );
}

export const NAV_ICONS: Record<NavKey, (props: IconProps) => ReactElement> = {
  today: IconToday,
  plan: IconPlan,
  car: IconCar,
  money: IconMoney,
  portfolio: IconPortfolio,
  chat: IconChat,
  team: IconTeam,
  settings: IconSettings,
};
