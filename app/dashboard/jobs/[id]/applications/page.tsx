import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FormAlert } from "@/components/form";
import { isApplicationStatus } from "@/lib/applications";
import { requireCompanyId } from "@/lib/auth";
import { isJobId } from "@/lib/jobs";
import { createClient } from "@/lib/supabase/server";
import type { Job } from "@/lib/types";
import {
  APPLICATION_COLUMNS,
  ApplicationsTable,
  StatusFilter,
  countByStatus,
  type ApplicationRow,
} from "../../../applications/applications-table";
import { JobStatusBadge } from "../../job-status-badge";

export const metadata = { title: "Pelamar Lowongan | HireFlow Lite" };

type Props = PageProps<"/dashboard/jobs/[id]/applications">;

export default function JobApplicationsPage({ params, searchParams }: Props) {
  return (
    <div className="space-y-6">
      <Link href="/dashboard/jobs" className="text-sm font-medium text-indigo-700 hover:underline">
        &larr; Kembali ke lowongan
      </Link>
      <Suspense fallback={<p className="text-sm text-zinc-500">Memuat pelamar…</p>}>
        <JobApplications params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function JobApplications({ params, searchParams }: Props) {
  const { id } = await params;
  if (!isJobId(id)) notFound();

  const companyId = await requireCompanyId();
  const supabase = await createClient();

  // Hanya lowongan milik perusahaan sendiri (katalog HR memang lintas perusahaan,
  // tetapi data pelamar perusahaan lain tidak boleh terlihat).
  const { data: job, error: jobError } = await supabase
    .from("jobs")
    .select("id, title, status")
    .eq("id", id)
    .eq("company_id", companyId)
    .maybeSingle()
    .overrideTypes<Pick<Job, "id" | "title" | "status">, { merge: false }>();

  if (jobError) return <FormAlert error="Lowongan gagal dimuat. Silakan muat ulang halaman." />;
  if (!job) notFound();

  const { data, error } = await supabase
    .from("applications")
    .select(APPLICATION_COLUMNS)
    .eq("job_id", job.id)
    .eq("company_id", companyId)
    .order("created_at", { ascending: false })
    .overrideTypes<ApplicationRow[], { merge: false }>();

  if (error) return <FormAlert error="Daftar pelamar gagal dimuat. Silakan muat ulang halaman." />;

  const { status } = await searchParams;
  const active = isApplicationStatus(status) ? status : null;
  const rows = active ? data.filter((app) => app.status === active) : data;

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-zinc-500">Pelamar lowongan</p>
          <h1 className="mt-1 flex flex-wrap items-center gap-3 text-3xl font-semibold tracking-tight text-zinc-900 [overflow-wrap:anywhere]">
            {job.title} <JobStatusBadge status={job.status} />
          </h1>
        </div>
        <Link
          href={`/dashboard/jobs/${job.id}`}
          className="rounded-md border border-zinc-300 px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50"
        >
          Detail lowongan
        </Link>
      </div>
      <StatusFilter basePath={`/dashboard/jobs/${job.id}/applications`} active={active} counts={countByStatus(data)} />
      <ApplicationsTable applications={rows} />
    </>
  );
}
