import Link from "next/link";
import { JobForm } from "../job-form";

export const metadata = { title: "Tambah Lowongan | HireFlow Lite" };

export default function NewJobPage() {
  return (
    <div className="mx-auto max-w-xl space-y-5">
      <Link href="/dashboard/jobs" className="text-sm font-medium text-indigo-700 hover:underline">
        &larr; Kembali ke lowongan
      </Link>
      <h1 className="text-3xl font-semibold tracking-tight text-zinc-900">Tambah lowongan</h1>
      <JobForm />
    </div>
  );
}
