import type { Metadata } from "next";
import { ChatScreen } from "@/components/chat/chat-screen";
import { messages } from "@/lib/messages";

export const metadata: Metadata = { title: messages.screens.chat.title };

/** Example content until this screen's ticket lands (SPEC §12). */
export default function Page() {
  return <ChatScreen />;
}
