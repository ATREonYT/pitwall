"use client";

import { useActionState, useEffect, useState } from "react";
import { createTeamAction, type FormState } from "@/app/(app)/onboarding/actions";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { messages } from "@/lib/messages";
import type { RegionOption } from "@/lib/regions";

const t = messages.onboarding.create;
const initial: FormState = { error: null };
const CLASSES = ["entry", "development", "professional"] as const;

export interface CreateTeamFormProps {
  regions: RegionOption[];
  defaultSeason: string;
}

export function CreateTeamForm({ regions, defaultSeason }: CreateTeamFormProps) {
  const [state, action, pending] = useActionState(createTeamAction, initial);
  // The browser's zone is only known after mount; the server renders UTC and never hydrates a mismatch.
  const [timezone, setTimezone] = useState("UTC");
  useEffect(() => {
    setTimezone(Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC");
  }, []);

  return (
    <form action={action}>
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="team-name">{t.name}</FieldLabel>
          <Input id="team-name" name="name" defaultValue={state.fields?.name} maxLength={80} autoComplete="organization" required />
        </Field>
        <Field>
          <FieldLabel htmlFor="team-country">{t.country}</FieldLabel>
          <NativeSelect id="team-country" name="country" defaultValue={state.fields?.country ?? ""} required>
            <NativeSelectOption value="" disabled>
              {t.countryPlaceholder}
            </NativeSelectOption>
            {regions.map((region) => (
              <NativeSelectOption key={region.code} value={region.code}>
                {region.name}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </Field>
        <Field>
          <FieldLabel htmlFor="team-class">{t.class}</FieldLabel>
          <NativeSelect id="team-class" name="class" defaultValue={state.fields?.class ?? "professional"} required>
            {CLASSES.map((value) => (
              <NativeSelectOption key={value} value={value}>
                {t.classes[value]}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </Field>
        <Field>
          <FieldLabel htmlFor="team-season">{t.season}</FieldLabel>
          <Input id="team-season" name="seasonLabel" defaultValue={state.fields?.seasonLabel ?? defaultSeason} maxLength={20} className="num" required />
          <FieldDescription>{t.seasonHint}</FieldDescription>
        </Field>
        <input type="hidden" name="timezone" value={timezone} />
        {state.error ? <FieldError>{state.error}</FieldError> : null}
        <Field>
          <Button type="submit" disabled={pending}>
            {t.submit}
          </Button>
        </Field>
      </FieldGroup>
    </form>
  );
}
