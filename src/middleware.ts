import { NextResponse, type NextRequest } from "next/server";
import { safeNext } from "@/lib/auth/next";
import { updateSession } from "@/lib/supabase/middleware";

const PROTECTED = ["/app", "/onboarding"];

function isProtected(pathname: string) {
  return PROTECTED.some((base) => pathname === base || pathname.startsWith(`${base}/`));
}

/** Unauthenticated /app/* goes to /login and comes back after login (SPEC §4.1). */
export async function middleware(request: NextRequest) {
  const { user, response } = await updateSession(request);
  const { pathname, search } = request.nextUrl;

  if (!user && isProtected(pathname)) {
    const login = request.nextUrl.clone();
    login.pathname = "/login";
    login.search = "";
    login.searchParams.set("next", `${pathname}${search}`);
    return NextResponse.redirect(login);
  }

  if (user && pathname === "/login") {
    const target = request.nextUrl.clone();
    const next = safeNext(request.nextUrl.searchParams.get("next"));
    const [path, query = ""] = next.split("?");
    target.pathname = path ?? "/app/today";
    target.search = query ? `?${query}` : "";
    return NextResponse.redirect(target);
  }

  return response;
}

export const config = {
  matcher: ["/app", "/app/:path*", "/onboarding", "/onboarding/:path*", "/login", "/join/:path*"],
};
