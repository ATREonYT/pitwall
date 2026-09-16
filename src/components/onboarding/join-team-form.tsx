"use client";

import { useActionState } from "react";
import { joinTeamAction, type FormState } from "@/app/(app)/onboarding/actions";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { messages } from "@/lib/messages";

const t = messages.onboarding.join;
const initial: FormState = { error: null };

export function JoinTeamForm() {
  const [state, action, pending] = useActionState(joinTeamAction, initial);
  return (
    <form action={action}>
      <FieldGroup>
        <Field data-invalid={state.error ? true : undefined}>
          <FieldLabel htmlFor="invite-code">{t.code}</FieldLabel>
          <Input
            id="invite-code"
            name="code"
            placeholder={t.placeholder}
            defaultValue={state.fields?.code}
            autoCapitalize="characters"
            autoComplete="off"
            spellCheck={false}
            maxLength={8}
            className="num text-lg uppercase tracking-[0.2em]"
            aria-invalid={state.error ? true : undefined}
            required
          />
          {state.error ? <FieldError>{state.error}</FieldError> : null}
        </Field>
        <Field>
          <Button type="submit" disabled={pending}>
            {t.submit}
          </Button>
        </Field>
      </FieldGroup>
    </form>
  );
}
