import type { MetadataRoute } from "next";

const site = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, "") ?? "http://localhost:3000";

/** The public pages are for search engines; a team's workspace and every sign-in path are not. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/app", "/api", "/onboarding", "/join", "/login", "/auth", "/render"] }],
    sitemap: `${site}/sitemap.xml`,
  };
}
