"use client";

import { useActionState } from "react";
import Link from "next/link";
import { FormAlert } from "@/components/form";
import type { Job } from "@/lib/types";
import { deleteJob, toggleJobStatus } from "./actions";

export function JobRowActions({ id, title, status }: Pick<Job, "id" | "title" | "status">) {
  const [statusState, statusAction, changingStatus] = useActionState(toggleJobStatus.bind(null, id, status), null);
  const [deleteState, deleteAction, deleting] = useActionState(deleteJob.bind(null, id), null);
  const pending = changingStatus || deleting;
  const statusLabel = status === "open" ? "Tutup" : "Buka kembali";

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 md:justify-end">
        <Link
          href={`/dashboard/jobs/${id}/applications`}
          aria-label={`Lihat pelamar ${title}`}
          className="font-medium text-indigo-700 hover:underline"
        >
          Lihat pelamar
        </Link>
        <Link
          href={`/dashboard/jobs/${id}/edit`}
          aria-label={`Edit ${title}`}
          className="font-medium text-indigo-700 hover:underline"
        >
          Edit
        </Link>
        <form action={statusAction}>
          <button
            type="submit"
            disabled={pending}
            aria-label={`${statusLabel} ${title}`}
            className="font-medium text-zinc-700 hover:underline disabled:opacity-50"
          >
            {changingStatus ? "Memproses…" : statusLabel}
          </button>
        </form>
        <form action={deleteAction}>
          <button
            type="button"
            disabled={pending}
            aria-label={`Hapus ${title}`}
            className="font-medium text-red-700 hover:underline disabled:opacity-50"
            onClick={(event) => {
              if (window.confirm(`Hapus lowongan “${title}”? Semua lamaran pada lowongan ini juga akan terhapus permanen.`)) {
                event.currentTarget.form?.requestSubmit();
              }
            }}
          >
            {deleting ? "Menghapus…" : "Hapus"}
          </button>
        </form>
      </div>
      <div aria-live="polite"><FormAlert error={deleteState?.error ?? statusState?.error} /></div>
    </div>
  );
}
