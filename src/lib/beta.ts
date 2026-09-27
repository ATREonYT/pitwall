import { z } from "zod";
import { isCountryCode } from "@/lib/regions";

/** Shared by the beta form and /api/beta. */
export const betaRequestSchema = z.object({
  email: z.string().trim().email().max(254),
  teamName: z.string().trim().min(1).max(80),
  country: z.string().trim().regex(/^[A-Z]{2}$/).refine(isCountryCode),
  message: z
    .string()
    .trim()
    .max(1000)
    .optional()
    .transform((value) => (value ? value : undefined)),
  /** Honeypot. Anything here means a bot. */
  website: z.string().optional(),
});

export type BetaRequestInput = z.infer<typeof betaRequestSchema>;
