import { Suspense } from "react";
import Link from "next/link";
import { FormAlert } from "@/components/form";
import { APPLICATION_STATUS_COLORS, APPLICATION_STATUS_LABELS } from "@/lib/applications";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { APPLICATION_STATUSES, type ApplicationStatus } from "@/lib/types";

export const metadata = { title: "Dashboard | HireFlow Lite" };

export default function DashboardPage() {
  return (
    <Suspense fallback={<p className="text-sm text-zinc-500">Memuat dashboard…</p>}>
      <DashboardContent />
    </Suspense>
  );
}

async function DashboardContent() {
  const profile = await requireProfile();
  const supabase = await createClient();

  const [activeJobs, totalApplications, ...statusResults] = await Promise.all([
    supabase
      .from("jobs")
      .select("id", { count: "exact", head: true })
      .eq("company_id", profile.company_id)
      .eq("status", "open"),
    supabase
      .from("applications")
      .select("id", { count: "exact", head: true })
      .eq("company_id", profile.company_id),
    ...APPLICATION_STATUSES.map((status) =>
      supabase
        .from("applications")
        .select("id", { count: "exact", head: true })
        .eq("company_id", profile.company_id)
        .eq("status", status),
    ),
  ]);

  const hasError =
    Boolean(activeJobs.error) ||
    Boolean(totalApplications.error) ||
    statusResults.some((result) => Boolean(result.error));

  const statusCounts = APPLICATION_STATUSES.map((status, index) => ({
    status,
    count: statusResults[index]?.count ?? 0,
  }));

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-zinc-900">
            Dashboard
          </h1>
          <p className="mt-2 text-sm text-zinc-600">
            Ringkasan rekrutmen untuk <strong>{profile.company.name}</strong>.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/jobs"
            className="rounded-md border border-zinc-300 px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50"
          >
            Lihat halaman publik
          </Link>
          <Link
            href="/dashboard/jobs/new"
            className="rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
          >
            Tambah lowongan
          </Link>
        </div>
      </div>

      {hasError ? (
        <FormAlert error="Statistik dashboard gagal dimuat. Silakan muat ulang halaman." />
      ) : (
        <>
          <section aria-labelledby="ringkasan-utama" className="space-y-3">
            <h2 id="ringkasan-utama" className="text-sm font-medium text-zinc-500">
              Ringkasan utama
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <SummaryCard
                label="Lowongan aktif"
                description="Lowongan berstatus Open milik perusahaan Anda"
                value={activeJobs.count ?? 0}
                href="/dashboard/jobs"
                linkLabel="Kelola lowongan"
              />
              <SummaryCard
                label="Total pelamar"
                description="Seluruh lamaran yang masuk ke perusahaan Anda"
                value={totalApplications.count ?? 0}
                href="/dashboard/applications"
                linkLabel="Lihat semua pelamar"
              />
            </div>
          </section>

          <section aria-labelledby="pelamar-per-status" className="space-y-3">
            <h2 id="pelamar-per-status" className="text-sm font-medium text-zinc-500">
              Pelamar per status
            </h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {statusCounts.map(({ status, count }) => (
                <StatusStatCard key={status} status={status} count={count} />
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
}

function SummaryCard({
  label,
  description,
  value,
  href,
  linkLabel,
}: {
  label: string;
  description: string;
  value: number;
  href: string;
  linkLabel: string;
}) {
  return (
    <div className="flex flex-col justify-between rounded-xl border border-zinc-200 bg-white p-6 shadow-sm">
      <div>
        <div className="text-sm font-medium text-zinc-600">{label}</div>
        <div className="mt-2 text-4xl font-semibold tracking-tight text-zinc-900">
          {value}
        </div>
        <p className="mt-2 text-xs text-zinc-500">{description}</p>
      </div>
      <div className="mt-4">
        <Link href={href} className="text-sm font-medium text-indigo-600 hover:underline">
          {linkLabel} &rarr;
        </Link>
      </div>
    </div>
  );
}

function StatusStatCard({
  status,
  count,
}: {
  status: ApplicationStatus;
  count: number;
}) {
  return (
    <Link
      href={`/dashboard/applications?status=${status}`}
      className="block rounded-xl border border-zinc-200 bg-white p-5 shadow-sm transition hover:border-zinc-300 hover:bg-zinc-50/50"
    >
      <span
        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${APPLICATION_STATUS_COLORS[status]}`}
      >
        {APPLICATION_STATUS_LABELS[status]}
      </span>
      <div className="mt-3 text-3xl font-semibold tracking-tight text-zinc-900">
        {count}
      </div>
      <p className="mt-1 text-xs text-zinc-500">kandidat</p>
    </Link>
  );
}
