import type { EmailOtpType } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { safeNext } from "@/lib/auth/next";
import { createSupabaseServerClient } from "@/lib/supabase/server";

/** Where the user was heading when they asked for a link; set by the login form, read once here. */
export const NEXT_COOKIE = "pw_next";

const EMAIL_TYPES: ReadonlySet<string> = new Set(["email", "magiclink", "signup", "invite", "recovery", "email_change"]);

/**
 * Email links land here with a token hash (see supabase/templates), which works even when the
 * link is opened on a different device from the one that requested it.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type");
  const store = await cookies();
  const next = safeNext(store.get(NEXT_COOKIE)?.value ?? searchParams.get("next"));

  if (tokenHash && type && EMAIL_TYPES.has(type)) {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.verifyOtp({ type: type as EmailOtpType, token_hash: tokenHash });
    if (!error) {
      const response = NextResponse.redirect(new URL(next, request.url));
      response.cookies.delete(NEXT_COOKIE);
      return response;
    }
  }

  return NextResponse.redirect(new URL("/login?error=callback", request.url));
}
