import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FormAlert } from "@/components/form";
import { requireCompanyId } from "@/lib/auth";
import { isJobId, jobDate } from "@/lib/jobs";
import { createClient } from "@/lib/supabase/server";
import type { Company, Job } from "@/lib/types";
import { JobStatusBadge } from "../job-status-badge";

export const metadata = { title: "Detail Lowongan | HireFlow Lite" };

type JobPageProps = Pick<PageProps<"/dashboard/jobs/[id]">, "params">;
type JobDetails = Omit<Job, "id"> & { company: Pick<Company, "name"> };

export default function JobPage({ params }: JobPageProps) {
  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <Link href="/dashboard/jobs" className="text-sm font-medium text-indigo-700 hover:underline">
        &larr; Kembali ke lowongan
      </Link>
      <Suspense fallback={<p className="text-sm text-zinc-500">Memuat detail lowongan…</p>}>
        <Details params={params} />
      </Suspense>
    </div>
  );
}

async function Details({ params }: JobPageProps) {
  const { id } = await params;
  if (!isJobId(id)) notFound();

  const companyId = await requireCompanyId();
  const supabase = await createClient();
  const { data: job, error } = await supabase
    .from("jobs")
    .select("company_id, title, description, status, created_at, company:companies!inner(name)")
    .eq("id", id)
    .maybeSingle()
    .overrideTypes<JobDetails, { merge: false }>();

  if (error) return <FormAlert error="Detail lowongan gagal dimuat. Silakan muat ulang halaman." />;
  if (!job) notFound();

  return (
    <article className="rounded-xl border border-zinc-200 bg-white p-6 shadow-sm sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-medium text-indigo-700 [overflow-wrap:anywhere]">{job.company.name}</p>
        <JobStatusBadge status={job.status} />
      </div>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight text-zinc-900 [overflow-wrap:anywhere]">{job.title}</h1>
      <p className="mt-3 text-sm text-zinc-600">
        Dibuat pada <time dateTime={job.created_at}>{jobDate.format(new Date(job.created_at))}</time>
      </p>
      <section className="mt-6 border-t border-zinc-200 pt-6">
        <h2 className="font-semibold text-zinc-900">Deskripsi lowongan</h2>
        <p className="mt-3 leading-7 whitespace-pre-wrap text-zinc-700 [overflow-wrap:anywhere]">
          {job.description || "Deskripsi belum tersedia."}
        </p>
      </section>
      {job.company_id === companyId && (
        <div className="mt-6 border-t border-zinc-200 pt-6">
          <Link
            href={`/dashboard/jobs/${id}/applications`}
            className="inline-block rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
          >
            Lihat pelamar
          </Link>
        </div>
      )}
    </article>
  );
}
