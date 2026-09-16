"use client";

import { useActionState, useEffect, useState } from "react";
import { createTeamAction, type FormState } from "@/app/(app)/onboarding/actions";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input, Select } from "@/components/ui/input";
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
    <form action={action} className="mt-5 flex flex-col gap-4">
      <Field label={t.name} htmlFor="team-name">
        <Input id="team-name" name="name" defaultValue={state.fields?.name} maxLength={80} autoComplete="organization" required />
      </Field>
      <Field label={t.country} htmlFor="team-country">
        <Select id="team-country" name="country" defaultValue={state.fields?.country ?? ""} required>
          <option value="" disabled>
            {t.countryPlaceholder}
          </option>
          {regions.map((region) => (
            <option key={region.code} value={region.code}>
              {region.name}
            </option>
          ))}
        </Select>
      </Field>
      <Field label={t.class} htmlFor="team-class">
        <Select id="team-class" name="class" defaultValue={state.fields?.class ?? "professional"} required>
          {CLASSES.map((value) => (
            <option key={value} value={value}>
              {t.classes[value]}
            </option>
          ))}
        </Select>
      </Field>
      <Field label={t.season} htmlFor="team-season" hint={t.seasonHint}>
        <Input id="team-season" name="seasonLabel" defaultValue={state.fields?.seasonLabel ?? defaultSeason} maxLength={20} className="num" required />
      </Field>
      <input type="hidden" name="timezone" value={timezone} />
      {state.error ? (
        <p role="alert" className="text-14 text-danger">
          {state.error}
        </p>
      ) : null}
      <Button type="submit" disabled={pending}>
        {t.submit}
      </Button>
    </form>
  );
}
