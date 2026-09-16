import type { Metadata } from "next";
import { Screen } from "@/components/shell/screen";
import { messages } from "@/lib/messages";

const t = messages.screens.chat;

export const metadata: Metadata = { title: t.title };

export default function ChatPage() {
  return <Screen title={t.title} empty={t.empty} />;
}
