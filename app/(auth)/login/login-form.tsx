"use client";

import { useActionState } from "react";
import { useSearchParams } from "next/navigation";
import { Field, FormAlert, SubmitButton } from "@/components/form";
import { login } from "../actions";

export function LoginForm() {
  const [state, formAction] = useActionState(login, null);
  const next = useSearchParams().get("next") ?? "/dashboard";

  return (
    <form action={formAction} className="space-y-4">
      <FormAlert error={state?.error} message={state?.message} />
      <input type="hidden" name="next" value={next} />
      <Field label="Email" name="email" type="email" autoComplete="email" />
      <Field
        label="Password"
        name="password"
        type="password"
        autoComplete="current-password"
      />
      <SubmitButton>Masuk</SubmitButton>
    </form>
  );
}
