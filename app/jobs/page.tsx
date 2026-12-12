import { Suspense } from "react";
import Link from "next/link";
import { FormAlert } from "@/components/form";
import { jobDate } from "@/lib/jobs";
import { openJobs, type PublicJob } from "./queries";

export const metadata = {
  title: "Lowongan Terbuka | HireFlow Lite",
  description: "Lihat lowongan terbuka dari perusahaan yang menggunakan HireFlow Lite.",
};

export default function PublicJobsPage() {
  return (
    <section className="space-y-8">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight text-zinc-900 sm:text-4xl">Lowongan terbuka</h1>
        <p className="mt-3 text-zinc-600">Pilih posisi untuk melihat deskripsi lengkap dan informasi lamaran.</p>
      </div>
      <Suspense fallback={<p className="text-sm text-zinc-500">Memuat lowongan…</p>}>
        <PublicJobList />
      </Suspense>
    </section>
  );
}

async function PublicJobList() {
  const { data: jobs, error } = await openJobs()
    .order("created_at", { ascending: false })
    .order("id")
    .overrideTypes<PublicJob[], { merge: false }>();

  if (error) return <FormAlert error="Daftar lowongan gagal dimuat. Silakan muat ulang halaman." />;
  if (jobs.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-zinc-300 bg-white p-8 text-center text-sm text-zinc-600">
        Belum ada lowongan terbuka saat ini.
      </p>
    );
  }

  return (
    <ul className="grid gap-4 sm:grid-cols-2">
      {jobs.map((job) => (
        <li key={job.id} className="flex flex-col rounded-xl border border-zinc-200 bg-white p-6 shadow-sm">
          <p className="text-sm font-medium text-indigo-700 [overflow-wrap:anywhere]">{job.company.name}</p>
          <h2 className="mt-1 text-xl font-semibold text-zinc-900 [overflow-wrap:anywhere]">{job.title}</h2>
          <p className="mt-3 mb-5 line-clamp-2 text-sm leading-6 text-zinc-600 [overflow-wrap:anywhere]">
            {job.description || "Deskripsi belum tersedia."}
          </p>
          <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-zinc-100 pt-4 text-sm">
            <time dateTime={job.created_at} className="text-zinc-600">{jobDate.format(new Date(job.created_at))}</time>
            <Link
              href={`/jobs/${job.id}`}
              prefetch={false}
              aria-label={`Lihat detail ${job.title} di ${job.company.name}`}
              className="font-medium text-indigo-700 hover:underline"
            >
              Lihat detail &rarr;
            </Link>
          </div>
        </li>
      ))}
    </ul>
  );
}
