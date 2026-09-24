import { NextResponse } from "next/server";
import { z } from "zod";
import { withUser } from "@/lib/db/client";
import { saveInvoiceRequest } from "@/lib/db/queries/billing";
import { sendEmail } from "@/lib/email";
import { getUser } from "@/lib/supabase/server";
import { getActiveTeam } from "@/lib/team";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const Body = z.object({
  school: z.string().trim().min(1).max(120),
  email: z.string().trim().email().max(200),
  teams: z.number().int().min(1).max(50),
  note: z.string().trim().max(1000).default(""),
});

/**
 * A school asking to pay by invoice. It is stored for SubOne to answer by hand, and copied to the
 * billing inbox when email is set up. Nothing is charged here.
 */
export async function POST(request: Request) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "signed out" }, { status: 401 });
  const body = Body.safeParse(await request.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: "bad request" }, { status: 400 });
  const active = await getActiveTeam(user.id);
  const request_ = { teamId: active?.team.id ?? null, userId: user.id, ...body.data };
  try {
    await withUser(user.id, (tx) => saveInvoiceRequest(tx, request_));
  } catch {
    return NextResponse.json({ error: "failed" }, { status: 500 });
  }
  const inbox = process.env.BILLING_EMAIL;
  if (inbox) {
    await sendEmail({
      to: inbox,
      subject: `Invoice request: ${body.data.school}`,
      text: [`School: ${body.data.school}`, `Email: ${body.data.email}`, `Teams: ${body.data.teams}`, `Team: ${active?.team.name ?? "none"}`, "", body.data.note].join("\n"),
    });
  }
  return NextResponse.json({ ok: true });
}
