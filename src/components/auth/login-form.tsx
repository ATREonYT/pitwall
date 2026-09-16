"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import type { OAuthProvider } from "@/lib/auth/providers";
import { fill, messages } from "@/lib/messages";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";

const t = messages.auth;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type Status = "idle" | "sending" | "sent";

export interface LoginFormProps {
  next: string;
  providers: OAuthProvider[];
  initialError: string | null;
}

/** Magic link first, OAuth buttons when configured (SPEC §4.1). */
export function LoginForm({ next, providers, initialError }: LoginFormProps) {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState<string | null>(initialError);

  const redirectTo = () => `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`;

  async function sendLink(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const address = email.trim();
    if (!EMAIL.test(address)) {
      setError(t.errors.invalidEmail);
      return;
    }
    setStatus("sending");
    setError(null);
    // The email link carries no destination (it may be opened on another device); remember it here.
    document.cookie = `pw_next=${encodeURIComponent(next)}; path=/; max-age=3600; samesite=lax`;
    const supabase = createSupabaseBrowserClient();
    const { error: sendError } = await supabase.auth.signInWithOtp({
      email: address,
      options: { emailRedirectTo: redirectTo() },
    });
    if (sendError) {
      setStatus("idle");
      setError(/rate/i.test(sendError.message) ? t.errors.rateLimit : t.errors.generic);
      return;
    }
    setStatus("sent");
  }

  async function continueWith(provider: OAuthProvider) {
    setError(null);
    const supabase = createSupabaseBrowserClient();
    const { error: oauthError } = await supabase.auth.signInWithOAuth({
      provider,
      options: { redirectTo: redirectTo() },
    });
    if (oauthError) setError(t.errors.generic);
  }

  if (status === "sent") {
    return (
      <div role="status" className="mt-8 rounded-md border border-line bg-panel p-5">
        <h2 className="text-22">{t.sentTitle}</h2>
        <p className="mt-2 text-16 text-muted">{fill(t.sentBody, { email: email.trim() })}</p>
        <Button variant="ghost" size="compact" className="mt-5" onClick={() => setStatus("idle")}>
          {t.useAnother}
        </Button>
      </div>
    );
  }

  return (
    <div className="mt-8">
      <form onSubmit={sendLink} noValidate className="flex flex-col gap-4">
        <Field label={t.email} htmlFor="email" error={error}>
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            placeholder={t.emailPlaceholder}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            disabled={status === "sending"}
            aria-invalid={error ? true : undefined}
            required
          />
        </Field>
        <Button type="submit" disabled={status === "sending"}>
          {status === "sending" ? t.sending : t.send}
        </Button>
      </form>
      {providers.length > 0 ? (
        <div className="mt-6 flex flex-col gap-3">
          <p className="label-mono text-center text-muted">{t.or}</p>
          {providers.map((provider) => (
            <Button key={provider} variant="ghost" onClick={() => continueWith(provider)}>
              {t[provider]}
            </Button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
