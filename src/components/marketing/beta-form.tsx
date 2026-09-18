"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { betaRequestSchema } from "@/lib/beta";
import { messages } from "@/lib/messages";
import type { RegionOption } from "@/lib/regions";

const t = messages.marketing.beta;

type Status = "idle" | "sending" | "sent";

export function BetaForm({ regions }: { regions: RegionOption[] }) {
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form).entries());
    const parsed = betaRequestSchema.safeParse(values);
    if (!parsed.success) {
      setError(t.invalid);
      return;
    }
    setStatus("sending");
    setError(null);
    try {
      const response = await fetch("/api/beta", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      if (!response.ok) throw new Error(String(response.status));
      setStatus("sent");
    } catch {
      setStatus("idle");
      setError(t.error);
    }
  }

  if (status === "sent") {
    return (
      <div role="status" className="flex flex-col gap-2 py-6">
        <p className="display-caps text-3xl sm:text-4xl">{t.successTitle}</p>
        <p className="text-muted-foreground">{t.successBody}</p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="field-lines text-left" data-testid="beta-form">
      <FieldGroup className="gap-7">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field>
            <FieldLabel htmlFor="beta-email">{t.email}</FieldLabel>
            <Input id="beta-email" name="email" type="email" autoComplete="email" required />
          </Field>
          <Field>
            <FieldLabel htmlFor="beta-team">{t.teamName}</FieldLabel>
            <Input id="beta-team" name="teamName" autoComplete="organization" maxLength={80} required />
          </Field>
        </div>
        <Field>
          <FieldLabel htmlFor="beta-country">{t.country}</FieldLabel>
          <NativeSelect id="beta-country" name="country" defaultValue="" required>
            <NativeSelectOption value="" disabled>
              {messages.onboarding.create.countryPlaceholder}
            </NativeSelectOption>
            {regions.map((region) => (
              <NativeSelectOption key={region.code} value={region.code}>
                {region.name}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </Field>
        <Field>
          <FieldLabel htmlFor="beta-message">{t.message}</FieldLabel>
          <Textarea id="beta-message" name="message" placeholder={t.messagePlaceholder} maxLength={1000} rows={3} />
        </Field>
        {/* Honeypot: real people never see or fill this. */}
        <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
        {error ? <FieldError>{error}</FieldError> : null}
        <Field>
          <Button type="submit" size="lg" className="w-fit rounded-full px-8" disabled={status === "sending"}>
            {status === "sending" ? t.sending : t.submit}
          </Button>
        </Field>
      </FieldGroup>
    </form>
  );
}
