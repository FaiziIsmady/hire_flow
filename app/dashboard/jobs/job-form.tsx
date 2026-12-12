"use client";

import { useActionState, useState } from "react";
import { Field, FormAlert, SubmitButton } from "@/components/form";
import { JOB_STATUSES, type Job } from "@/lib/types";
import { saveJob } from "./actions";

export function JobForm({ job }: { job?: Pick<Job, "id" | "title" | "description" | "status"> }) {
  const [title, setTitle] = useState(job?.title ?? "");
  const [description, setDescription] = useState(job?.description ?? "");
  const [status, setStatus] = useState<string>(job?.status ?? "open");
  const [state, formAction] = useActionState(saveJob.bind(null, job?.id ?? null), null);

  return (
    <form action={formAction} className="space-y-5 rounded-xl border border-zinc-200 bg-white p-6 shadow-sm">
      <div aria-live="polite"><FormAlert error={state?.error} /></div>
      <Field label="Judul lowongan" name="title" value={title} onChange={(event) => setTitle(event.target.value)} />
      <label className="block">
        <span className="mb-1 block text-sm font-medium text-zinc-700">Deskripsi</span>
        <textarea
          name="description"
          rows={6}
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          className="block w-full rounded-md border border-zinc-300 px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200"
        />
      </label>
      <label className="block">
        <span className="mb-1 block text-sm font-medium text-zinc-700">Status</span>
        <select
          name="status"
          value={status}
          onChange={(event) => setStatus(event.target.value)}
          className="w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200"
        >
          {JOB_STATUSES.map((value) => (
            <option key={value} value={value}>{value === "open" ? "Open" : "Closed"}</option>
          ))}
        </select>
        <span className="mt-2 block text-sm text-zinc-600">Hanya lowongan Open yang tampil di halaman publik.</span>
      </label>
      <SubmitButton pendingText="Menyimpan…">{job ? "Simpan perubahan" : "Tambah lowongan"}</SubmitButton>
    </form>
  );
}
