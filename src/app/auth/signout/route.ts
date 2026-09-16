import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { clearActiveTeamCookie } from "@/lib/team";

export async function POST(request: NextRequest) {
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut();
  await clearActiveTeamCookie();
  return NextResponse.redirect(new URL("/login", request.url), 303);
}
