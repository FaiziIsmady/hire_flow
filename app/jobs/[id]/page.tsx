import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FormAlert } from "@/components/form";
import { isJobId, jobDate } from "@/lib/jobs";
import { openJobs, type PublicJob } from "../queries";

export const metadata = { title: "Detail Lowongan | HireFlow Lite" };

type PublicJobProps = PageProps<"/jobs/[id]">;

export default function PublicJobPage({ params }: PublicJobProps) {
  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <Link href="/jobs" className="text-sm font-medium text-indigo-700 hover:underline">
        &larr; Kembali ke lowongan terbuka
      </Link>
      <Suspense fallback={<p className="text-sm text-zinc-500">Memuat detail lowongan…</p>}>
        <JobDetails params={params} />
      </Suspense>
    </div>
  );
}

async function JobDetails({ params }: Pick<PublicJobProps, "params">) {
  const { id } = await params;
  if (!isJobId(id)) notFound();

  const { data: job, error } = await openJobs()
    .eq("id", id)
    .maybeSingle()
    .overrideTypes<PublicJob, { merge: false }>();

  if (error) return <FormAlert error="Detail lowongan gagal dimuat. Silakan muat ulang halaman." />;
  if (!job) notFound();

  return (
    <article className="rounded-xl border border-zinc-200 bg-white p-6 shadow-sm sm:p-8">
      <p className="text-sm font-medium text-indigo-700 [overflow-wrap:anywhere]">{job.company.name}</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight text-zinc-900 [overflow-wrap:anywhere]">{job.title}</h1>
      <p className="mt-3 text-sm text-zinc-600">
        Dibuat pada <time dateTime={job.created_at}>{jobDate.format(new Date(job.created_at))}</time>
      </p>
      <div className="mt-6 border-t border-zinc-200 pt-6">
        <h2 className="font-semibold text-zinc-900">Deskripsi lowongan</h2>
        <p className="mt-3 leading-7 whitespace-pre-wrap text-zinc-700 [overflow-wrap:anywhere]">
          {job.description || "Deskripsi belum tersedia."}
        </p>
      </div>
      <p className="mt-6 rounded-lg bg-zinc-50 p-4 text-sm text-zinc-600">Formulir lamaran online belum tersedia.</p>
    </article>
  );
}
