import { notFound } from "next/navigation";
import { TodayScreen } from "@/components/today/today-screen";
import { PlanScreen } from "@/components/plan/plan-screen";
import { CarScreen } from "@/components/car/car-screen";
import { VersionDetail } from "@/components/car/version-detail";
import { MoneyScreen } from "@/components/money/money-screen";
import { MarketingScreen } from "@/components/marketing/marketing-screen";
import { PortfolioScreen } from "@/components/portfolio/portfolio-screen";
import { ChatScreen } from "@/components/chat/chat-screen";
import { TeamScreen } from "@/components/team/team-screen";
import { SettingsScreen } from "@/components/settings/settings-screen";
export default async function Preview({params}:{params:Promise<{path?:string[]}>}){const {path=[]}=await params;
 if(path[0]==='car'&&path[1]==='v'&&path[2])return <VersionDetail id={path[2]}/>;
 const screens={today:TodayScreen,plan:PlanScreen,car:CarScreen,money:MoneyScreen,marketing:MarketingScreen,portfolio:PortfolioScreen,chat:ChatScreen,team:TeamScreen,settings:SettingsScreen};
 const Screen=screens[(path[0]??'today') as keyof typeof screens];if(!Screen||path.length>1)notFound();return <Screen/>;}
