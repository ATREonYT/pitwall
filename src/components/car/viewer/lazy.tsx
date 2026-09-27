"use client";

import dynamic from "next/dynamic";
import { createContext, useContext, type ComponentProps } from "react";
import type { CarViewer as Viewer } from "@/components/car/viewer/car-viewer";
import { LoadingBar } from "@/components/car/viewer/loading-bar";
import { useModels } from "@/lib/car/models";
import { messages } from "@/lib/messages";

/** The still of the version being opened, for the moment before the viewer's own code arrives. */
const Still = createContext<string | undefined>(undefined);

/**
 * The viewer pulls in three.js, so it is loaded only when the tab is opened and never on the
 * server. Everything else on Engineering stays as light as it was. While its code arrives the
 * panel already holds a still of the car and says what it is doing, so it never sits blank.
 */
const Lazy = dynamic(() => import("@/components/car/viewer/car-viewer").then((module) => module.CarViewer), { ssr: false, loading: () => <Opening /> });

export function CarViewer(props: ComponentProps<typeof Viewer>) {
  const poster = useModels((state) => state.posterFor(props.version.id));
  return (
    <Still.Provider value={poster}>
      <Lazy {...props} />
    </Still.Provider>
  );
}

/** The viewer's own frame, empty but for the still: the toolbar's height above it and the hint line's below. */
function Opening() {
  const poster = useContext(Still);
  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(19rem,21rem)] [&>*]:min-w-0">
      <div className="bg-panel border-border/50 relative flex min-h-[24rem] flex-col overflow-hidden rounded-2xl border xl:h-[min(72vh,46rem)]">
        <div className="h-11 shrink-0" />
        <div className="relative flex-1">
          {poster ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={poster} alt="" aria-hidden="true" className="pointer-events-none absolute inset-0 size-full object-contain" />
          ) : null}
          <LoadingBar label={messages.screens.car.viewer.opening} />
        </div>
        <div className="h-8 shrink-0" />
      </div>
    </div>
  );
}
