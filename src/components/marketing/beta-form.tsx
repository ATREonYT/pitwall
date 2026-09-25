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

/** What went wrong on the server, in the words the form shows: only a 400 is about the fields. */
function failure(status: number | null): string {
  if (status === 400) return t.error;
  if (status === 429) return t.busy;
  return t.down;
}

export function BetaForm({ regions }: { regions: RegionOption[] }) {
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState<string | null>(null);
  // The fields that failed the last check, marked until they are edited.
  const [invalid, setInvalid] = useState<ReadonlySet<string>>(new Set());
  const marked = (name: string) => (invalid.has(name) ? { "aria-invalid": true, "aria-describedby": "beta-error" } : {});

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form).entries());
    const parsed = betaRequestSchema.safeParse(values);
    if (!parsed.success) {
      const names = new Set(parsed.error.issues.map((issue) => String(issue.path[0])));
      setInvalid(names);
      setError(t.invalid);
      [...form.elements].find((element): element is HTMLElement => names.has((element as HTMLInputElement).name))?.focus();
      return;
    }
    setStatus("sending");
    setError(null);
    setInvalid(new Set());
    let code: number | null = null;
    try {
      const response = await fetch("/api/beta", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      code = response.status;
      if (!response.ok) throw new Error(String(response.status));
      setStatus("sent");
    } catch {
      setStatus("idle");
      setError(failure(code));
    }
  }

  function edited(event: FormEvent<HTMLFormElement>) {
    const name = (event.target as HTMLInputElement).name;
    if (!invalid.has(name)) return;
    const next = new Set(invalid);
    next.delete(name);
    setInvalid(next);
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
    <form onSubmit={submit} onChange={edited} noValidate className="field-lines text-left" data-testid="beta-form">
      <FieldGroup className="gap-7">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field>
            <FieldLabel htmlFor="beta-email">{t.email}</FieldLabel>
            <Input id="beta-email" name="email" type="email" autoComplete="email" required {...marked("email")} />
          </Field>
          <Field>
            <FieldLabel htmlFor="beta-team">{t.teamName}</FieldLabel>
            <Input id="beta-team" name="teamName" autoComplete="organization" maxLength={80} required {...marked("teamName")} />
          </Field>
        </div>
        <Field>
          <FieldLabel htmlFor="beta-country">{t.country}</FieldLabel>
          <NativeSelect id="beta-country" name="country" defaultValue="" required {...marked("country")}>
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
          <Textarea id="beta-message" name="message" placeholder={t.messagePlaceholder} maxLength={1000} rows={3} {...marked("message")} />
        </Field>
        {/* Honeypot: real people never see or fill this. */}
        <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
        {error ? <FieldError id="beta-error">{error}</FieldError> : null}
        <Field>
          <Button type="submit" size="lg" className="w-fit px-8" disabled={status === "sending"}>
            {status === "sending" ? t.sending : t.submit}
          </Button>
        </Field>
      </FieldGroup>
    </form>
  );
}
