import { messages } from "@/lib/messages";

/** Public-site facts. The domain lands here once O1 is answered. */
export const siteConfig = {
  name: messages.app.name,
  description: messages.app.tagline,
  /** Example deadline used by the demo timing board (from the prototype). */
  exampleDeadline: "2026-12-02T23:00:00Z",
  links: {
    login: "/login",
    app: "/app/today",
    beta: "#beta",
    modules: "#modules",
    points: "#points",
    ai: "#ai",
    sponsors: "#sponsors",
    privacy: "/privacy",
    terms: "/terms",
  },
};
