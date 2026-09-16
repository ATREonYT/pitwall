import { NextResponse, type NextRequest } from "next/server";
import { betaRequestSchema } from "@/lib/beta";
import { getAdminDb } from "@/lib/db/client";
import { betaRequests } from "@/lib/db/schema";

/** Small in-memory limiter: a handful of requests per address per hour is plenty for a beta form. */
const WINDOW_MS = 60 * 60 * 1000;
const LIMIT = 5;
const hits = new Map<string, number[]>();

function allowed(key: string): boolean {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((at) => now - at < WINDOW_MS);
  if (recent.length >= LIMIT) return false;
  recent.push(now);
  hits.set(key, recent);
  return true;
}

/** Beta CTA (SPEC §4.10): inserts a beta_requests row. No mailing-list SDK. */
export async function POST(request: NextRequest) {
  const body: unknown = await request.json().catch(() => null);
  const parsed = betaRequestSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ ok: false, error: "invalid" }, { status: 400 });

  // Bots fill the hidden field; pretend it worked and store nothing.
  if (parsed.data.website) return NextResponse.json({ ok: true });

  const address = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (!allowed(address)) return NextResponse.json({ ok: false, error: "rate_limited" }, { status: 429 });

  try {
    await getAdminDb().insert(betaRequests).values({
      email: parsed.data.email,
      teamName: parsed.data.teamName,
      country: parsed.data.country,
      message: parsed.data.message ?? null,
    });
  } catch (error) {
    console.error("beta request failed", error instanceof Error ? error.message : error);
    return NextResponse.json({ ok: false, error: "storage" }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
