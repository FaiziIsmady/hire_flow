import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FormAlert } from "@/components/form";
import { requireCompanyId } from "@/lib/auth";
import { isJobId } from "@/lib/jobs";
import { createClient } from "@/lib/supabase/server";
import { JobForm } from "../../job-form";

export const metadata = { title: "Edit Lowongan | HireFlow Lite" };

type EditJobProps = PageProps<"/dashboard/jobs/[id]/edit">;

export default function EditJobPage({ params }: EditJobProps) {
  return (
    <div className="mx-auto max-w-xl space-y-5">
      <Link href="/dashboard/jobs" className="text-sm font-medium text-indigo-700 hover:underline">
        &larr; Kembali ke lowongan
      </Link>
      <h1 className="text-3xl font-semibold tracking-tight text-zinc-900">Edit lowongan</h1>
      <Suspense fallback={<p className="text-sm text-zinc-500">Memuat lowongan…</p>}>
        <EditJobForm params={params} />
      </Suspense>
    </div>
  );
}

async function EditJobForm({ params }: Pick<EditJobProps, "params">) {
  const { id } = await params;
  if (!isJobId(id)) notFound();

  const companyId = await requireCompanyId();
  const supabase = await createClient();
  const { data: job, error } = await supabase
    .from("jobs")
    .select("id, title, description, status")
    .eq("id", id)
    .eq("company_id", companyId)
    .maybeSingle();

  if (error) return <FormAlert error="Lowongan gagal dimuat. Silakan muat ulang halaman." />;
  if (!job) notFound();

  return <JobForm key={job.id} job={job} />;
}
