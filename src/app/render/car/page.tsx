import type { Metadata } from "next";
import { Suspense } from "react";
import { CarStill } from "@/components/marketing/car-still";

/**
 * A bare stage for the site's pictures of the sample car: no chrome, no grid, one look, one angle.
 * Nothing links here; `pnpm site:graphics` opens it and photographs the canvas.
 */
export const metadata: Metadata = { title: "Car still", robots: { index: false, follow: false } };

export default function CarStillPage() {
  return (
    <Suspense>
      <CarStill />
    </Suspense>
  );
}
