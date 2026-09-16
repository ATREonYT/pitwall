"use client";

import { useActionState } from "react";
import { joinTeamAction, type FormState } from "@/app/(app)/onboarding/actions";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { messages } from "@/lib/messages";

const t = messages.onboarding.join;
const initial: FormState = { error: null };

export function JoinTeamForm() {
  const [state, action, pending] = useActionState(joinTeamAction, initial);
  return (
    <form action={action} className="mt-5 flex flex-col gap-4">
      <Field label={t.code} htmlFor="invite-code" error={state.error}>
        <Input
          id="invite-code"
          name="code"
          placeholder={t.placeholder}
          defaultValue={state.fields?.code}
          autoCapitalize="characters"
          autoComplete="off"
          spellCheck={false}
          maxLength={8}
          className="num uppercase tracking-label"
          aria-invalid={state.error ? true : undefined}
          required
        />
      </Field>
      <Button type="submit" disabled={pending}>
        {t.submit}
      </Button>
    </form>
  );
}
