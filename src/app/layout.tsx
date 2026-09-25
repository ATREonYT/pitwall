import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import type { ReactNode } from "react";
import "./globals.css";
import "./refinement.css";
import "./stage.css";
import { Toaster } from "@/components/ui/sonner";
import { messages } from "@/lib/messages";

/** DESIGN.md §2: Geist for everything you read, Geist Mono for every number, key and label. */
const sans = Geist({ subsets: ["latin"], variable: "--font-geist", display: "swap" });
const mono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono", display: "swap" });

const site = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, "") ?? "http://localhost:3000";
/** The card a shared link shows (`pnpm site:graphics`); each page's own title and description go with it. */
const SHARE = { url: "/site/share.jpg", width: 1200, height: 630, alt: messages.site.meta.shareAlt };

export const metadata: Metadata = {
  metadataBase: new URL(site),
  title: {
    default: messages.app.name,
    template: `%s · ${messages.app.name}`,
  },
  description: messages.app.tagline,
  applicationName: messages.app.name,
  openGraph: { type: "website", siteName: messages.app.name, locale: "en_GB", images: [SHARE] },
  twitter: { card: "summary_large_image" },
  icons: {
    icon: [{ url: "/icon.svg", type: "image/svg+xml" }, { url: "/brand/app-icon-192.png", sizes: "192x192", type: "image/png" }],
    apple: [{ url: "/brand/apple-touch-icon-180.png", sizes: "180x180", type: "image/png" }],
  },
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
  colorScheme: "light",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
};

/** Light only: a white canvas, near-black ink, the team's colour on the marks (see globals.css). */
export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${mono.variable}`} style={{ colorScheme: "light" }}>
      <body>
        {children}
        {/* Anything that can be removed says so here, with a way back. */}
        <Toaster position="bottom-right" closeButton />
      </body>
    </html>
  );
}
