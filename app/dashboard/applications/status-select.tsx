"use client";

import { useState, useTransition } from "react";
import { APPLICATION_STATUS_COLORS, APPLICATION_STATUS_LABELS } from "@/lib/applications";
import { APPLICATION_STATUSES, type ApplicationStatus } from "@/lib/types";
import { updateApplicationStatus } from "./actions";

/** Dropdown status: langsung tersimpan saat dipilih, tanpa tombol simpan. */
export function StatusSelect({
  id,
  name,
  status,
}: {
  id: string;
  name: string;
  status: ApplicationStatus;
}) {
  const [value, setValue] = useState(status);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function change(next: ApplicationStatus) {
    const previous = value;
    setValue(next);
    setError(null);
    startTransition(async () => {
      const result = await updateApplicationStatus(id, next);
      if (result?.error) {
        setValue(previous);
        setError(result.error);
      }
    });
  }

  return (
    <div className="space-y-1">
      <select
        aria-label={`Status lamaran ${name}`}
        value={value}
        disabled={pending}
        onChange={(event) => change(event.currentTarget.value as ApplicationStatus)}
        className={`rounded-md border px-2 py-1.5 text-sm font-medium outline-none focus:ring-2 focus:ring-indigo-200 disabled:opacity-60 ${APPLICATION_STATUS_COLORS[value]}`}
      >
        {APPLICATION_STATUSES.map((option) => (
          <option key={option} value={option}>
            {APPLICATION_STATUS_LABELS[option]}
          </option>
        ))}
      </select>
      <div aria-live="polite" className="text-xs">
        {pending && <span className="text-zinc-500">Menyimpan…</span>}
        {error && <span className="text-red-700">{error}</span>}
      </div>
    </div>
  );
}
