"use client";

import { useActionState } from "react";
import { Field, FormAlert, SubmitButton } from "@/components/form";
import { applyToJob } from "./actions";

export function ApplyForm({ jobId }: { jobId: string }) {
  const [state, formAction] = useActionState(applyToJob.bind(null, jobId), null);
  const values = state?.values;

  return (
    <section id="lamar" className="mt-6 border-t border-zinc-200 pt-6">
      <h2 className="font-semibold text-zinc-900">Kirim lamaran</h2>
      <p className="mt-1 text-sm text-zinc-600">
        Tidak perlu membuat akun. CV disimpan aman dan hanya bisa dibuka oleh HR perusahaan ini.
      </p>
      {/* key: setelah error, field diisi ulang dengan nilai yang tadi dikirim */}
      <form key={state?.error ? JSON.stringify(values) : "new"} action={formAction} className="mt-4 space-y-4">
        <Field label="Nama lengkap" name="name" autoComplete="name" maxLength={200} defaultValue={values?.name} />
        <Field label="Email" name="email" type="email" autoComplete="email" maxLength={200} defaultValue={values?.email} />
        <Field
          label="No. HP (opsional)"
          name="phone"
          type="tel"
          autoComplete="tel"
          required={false}
          maxLength={30}
          defaultValue={values?.phone}
        />
        <Field
          label="CV (PDF, maks. 2 MB)"
          name="cv"
          type="file"
          accept="application/pdf,.pdf"
          className="w-full rounded-md border border-zinc-300 text-sm text-zinc-700 file:mr-3 file:border-0 file:bg-indigo-50 file:px-3 file:py-2 file:text-sm file:font-medium file:text-indigo-700 hover:file:bg-indigo-100"
        />
        <div aria-live="polite">
          <FormAlert error={state?.error} message={state?.message} />
        </div>
        <SubmitButton pendingText="Mengirim lamaran…">Kirim lamaran</SubmitButton>
      </form>
    </section>
  );
}
