import type { Metadata } from "next";
import { VersionDetail } from "@/components/car/version-detail";
import { messages } from "@/lib/messages";

export const metadata: Metadata = { title: messages.screens.car.title };

/** Version detail (SPEC §3: /app/car/v/[id]). */
export default async function VersionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <VersionDetail id={id} />;
}
