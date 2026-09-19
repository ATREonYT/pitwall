"use client";

import dynamic from "next/dynamic";
import { messages } from "@/lib/messages";

/**
 * The viewer pulls in three.js, so it is loaded only when the tab is opened and never on the
 * server. Everything else on Car stays as light as it was.
 */
export const CarViewer = dynamic(() => import("@/components/car/viewer/car-viewer").then((module) => module.CarViewer), {
  ssr: false,
  loading: () => (
    <div className="bg-panel border-border/50 text-muted-foreground flex min-h-[24rem] items-center justify-center rounded-2xl border text-sm xl:min-h-[34rem]">
      {messages.screens.car.viewer.title}
    </div>
  ),
});
