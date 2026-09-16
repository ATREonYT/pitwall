export const OAUTH_PROVIDERS = ["google", "apple"] as const;
export type OAuthProvider = (typeof OAUTH_PROVIDERS)[number];

/** Buttons shown on /login. Empty until Alex configures the providers in Supabase (see .env.example). */
export function enabledOAuthProviders(value = process.env.NEXT_PUBLIC_AUTH_PROVIDERS ?? ""): OAuthProvider[] {
  const wanted = new Set(value.split(",").map((entry) => entry.trim().toLowerCase()));
  return OAUTH_PROVIDERS.filter((provider) => wanted.has(provider));
}
