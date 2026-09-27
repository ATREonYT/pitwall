import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { messages } from "@/lib/messages";
import { TodayScreen } from "@/components/today/today-screen";
import { PlanScreen } from "@/components/plan/plan-screen";
import { CarScreen } from "@/components/car/car-screen";
import { VersionDetail } from "@/components/car/version-detail";
import { MoneyScreen } from "@/components/money/money-screen";
import { RaceScreen } from "@/components/race/race-screen";
import { MarketingScreen } from "@/components/marketing/marketing-screen";
import { PitchScreen } from "@/components/pitch/pitch-screen";
import { PortfolioScreen } from "@/components/portfolio/portfolio-screen";
import { ChatScreen } from "@/components/chat/chat-screen";
import { TeamScreen } from "@/components/team/team-screen";
import { SettingsScreen } from "@/components/settings/settings-screen";
import { StartScreen } from "@/components/start/first-run";
import { ShareScreen } from "@/components/share/share-screen";
export default async function Preview({params}:{params:Promise<{path?:string[]}>}){const {path=[]}=await params;
 if(path[0]==='car'&&path[1]==='v'&&path[2])return <VersionDetail id={path[2]}/>;
 const screens={today:TodayScreen,plan:PlanScreen,car:CarScreen,race:RaceScreen,money:MoneyScreen,marketing:MarketingScreen,pitch:PitchScreen,portfolio:PortfolioScreen,chat:ChatScreen,team:TeamScreen,settings:SettingsScreen,start:StartScreen,share:ShareScreen};
 const Screen=screens[(path[0]??'today') as keyof typeof screens];if(!Screen||path.length>1)notFound();return <Screen/>;}


/** Each preview screen carries its own title and one line about it, the way the signed-in app does. */
export async function generateMetadata({ params }: { params: Promise<{ path?: string[] }> }): Promise<Metadata> {
  const { path = [] } = await params;
  const key = (path[0] ?? "today") as keyof typeof messages.screens;
  const screen = messages.screens[key] as { title?: string; blurb?: string } | undefined;
  if (!screen?.title) return {};
  return { title: screen.title, description: screen.blurb ?? messages.app.tagline };
}
