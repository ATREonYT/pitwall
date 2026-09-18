import { messages } from "@/lib/messages";

/** Public-site facts. The domain lands here once O1 is answered. */
export const siteConfig = {
  name: messages.app.name,
  description: messages.app.tagline,
  links: {
    login: "/login",
    app: "/app/today",
    beta: "#beta",
    product: "#product",
    ai: "#ai",
    sponsors: "#sponsors",
    privacy: "/privacy",
    terms: "/terms",
  },
};
