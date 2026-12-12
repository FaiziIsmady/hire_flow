import { Suspense } from "react";
import Link from "next/link";
import { FormAlert } from "@/components/form";
import { requireCompanyId } from "@/lib/auth";
import { jobDate } from "@/lib/jobs";
import { createClient } from "@/lib/supabase/server";
import type { Company, Job } from "@/lib/types";
import { JobRowActions } from "./job-row-actions";
import { JobStatusBadge } from "./job-status-badge";

export const metadata = { title: "Kelola Lowongan | HireFlow Lite" };

type JobListItem = Pick<Job, "id" | "company_id" | "title" | "status" | "created_at"> & {
  company: Pick<Company, "name">;
};

const messages: Readonly<Record<string, string | undefined>> = {
  created: "Lowongan berhasil ditambahkan.",
  updated: "Perubahan lowongan berhasil disimpan.",
  deleted: "Lowongan berhasil dihapus.",
  opened: "Lowongan dibuka kembali dan tampil di halaman publik.",
  closed: "Lowongan ditutup dan disembunyikan dari halaman publik.",
};

export default function JobsPage({ searchParams }: PageProps<"/dashboard/jobs">) {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-zinc-900">Lowongan</h1>
          <p className="mt-2 text-sm text-zinc-600">Lihat semua lowongan dan kelola lowongan perusahaan Anda.</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Link href="/jobs" className="rounded-md border border-zinc-300 px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50">
            Lihat halaman publik
          </Link>
          <Link href="/dashboard/jobs/new" className="rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700">
            Tambah lowongan
          </Link>
        </div>
      </div>
      <Suspense fallback={<p className="text-sm text-zinc-500">Memuat lowongan…</p>}>
        <JobList searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function JobList({ searchParams }: Pick<PageProps<"/dashboard/jobs">, "searchParams">) {
  const companyId = await requireCompanyId();
  const supabase = await createClient();
  const { data: jobs, error } = await supabase
    .from("jobs")
    .select("id, company_id, title, status, created_at, company:companies!inner(name)")
    .order("created_at", { ascending: false })
    .order("id")
    .overrideTypes<JobListItem[], { merge: false }>();

  if (error) return <FormAlert error="Daftar lowongan gagal dimuat. Silakan muat ulang halaman." />;

  const { result } = await searchParams;
  const message = typeof result === "string" && Object.hasOwn(messages, result) ? messages[result] : undefined;

  return (
    <>
      {message && <div role="status"><FormAlert message={message} /></div>}
      {jobs.length === 0 ? (
        <p className="rounded-xl border border-dashed border-zinc-300 p-8 text-center text-sm text-zinc-600">
          Belum ada lowongan. Pilih <strong>Tambah lowongan</strong> untuk membuatnya.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-zinc-200 bg-zinc-50 text-zinc-600">
              <tr>
                <th scope="col" className="px-4 py-3 font-medium sm:px-6">Judul</th>
                <th scope="col" className="px-4 py-3 font-medium">Perusahaan</th>
                <th scope="col" className="px-4 py-3 font-medium">Status</th>
                <th scope="col" className="px-4 py-3 font-medium">Tanggal dibuat</th>
                <th scope="col" className="px-4 py-3 font-medium md:text-right sm:px-6">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200">
              {jobs.map((job) => (
                <tr key={job.id}>
                  <th scope="row" className="px-4 py-4 align-top font-medium [overflow-wrap:anywhere] sm:px-6">
                    <Link href={`/dashboard/jobs/${job.id}`} className="text-indigo-700 hover:underline">
                      {job.title}
                    </Link>
                  </th>
                  <td className="px-4 py-4 align-top text-zinc-700 [overflow-wrap:anywhere]">{job.company.name}</td>
                  <td className="px-4 py-4 align-top"><JobStatusBadge status={job.status} /></td>
                  <td className="px-4 py-4 align-top whitespace-nowrap text-zinc-600">
                    <time dateTime={job.created_at}>{jobDate.format(new Date(job.created_at))}</time>
                  </td>
                  <td className="px-4 py-4 align-top sm:px-6">
                    {job.company_id === companyId && (
                      <JobRowActions key={job.status} id={job.id} title={job.title} status={job.status} />
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
