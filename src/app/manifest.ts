import type { MetadataRoute } from "next";
import { messages } from "@/lib/messages";

/** Installable on a phone's home screen (SPEC T38): opens straight on Today, white like the rest. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: messages.app.name,
    short_name: messages.app.name,
    description: messages.app.manifestDescription,
    start_url: "/app/today",
    scope: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#ffffff",
    icons: [
      { src: "/brand/app-icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/brand/app-icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/brand/app-icon.svg", sizes: "any", type: "image/svg+xml" },
    ],
  };
}
