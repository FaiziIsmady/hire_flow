"use client";

import { useActionState } from "react";
import { Field, FormAlert, SubmitButton } from "@/components/form";
import { register } from "../actions";

export function RegisterForm() {
  const [state, formAction] = useActionState(register, null);

  return (
    <form action={formAction} className="space-y-4">
      <FormAlert error={state?.error} message={state?.message} />
      <Field
        label="Nama perusahaan"
        name="company_name"
        placeholder="PT Contoh Sejahtera"
        autoComplete="organization"
      />
      <Field label="Nama lengkap" name="full_name" autoComplete="name" />
      <Field label="Email" name="email" type="email" autoComplete="email" />
      <Field
        label="Password"
        name="password"
        type="password"
        minLength={6}
        autoComplete="new-password"
      />
      <SubmitButton pendingText="Mendaftarkan...">Daftar</SubmitButton>
    </form>
  );
}
