import type { Metadata } from "next";
import { CarScreen } from "@/components/car/car-screen";
import { messages } from "@/lib/messages";

export const metadata: Metadata = { title: messages.screens.car.title };

/** Example content until this screen's ticket lands (SPEC §12). */
export default function Page() {
  return <CarScreen />;
}
