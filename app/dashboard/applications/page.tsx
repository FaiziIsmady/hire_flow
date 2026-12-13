import { Suspense } from "react";
import { FormAlert } from "@/components/form";
import { isApplicationStatus } from "@/lib/applications";
import { requireCompanyId } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import {
  APPLICATION_COLUMNS,
  ApplicationsTable,
  StatusFilter,
  countByStatus,
  type ApplicationRow,
} from "./applications-table";

export const metadata = { title: "Pelamar | HireFlow Lite" };

export default function ApplicationsPage({ searchParams }: PageProps<"/dashboard/applications">) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight text-zinc-900">Pelamar</h1>
        <p className="mt-2 text-sm text-zinc-600">
          Semua kandidat yang melamar ke lowongan perusahaan Anda. Ubah status lewat dropdown.
        </p>
      </div>
      <Suspense fallback={<p className="text-sm text-zinc-500">Memuat pelamar…</p>}>
        <ApplicationList searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function ApplicationList({ searchParams }: Pick<PageProps<"/dashboard/applications">, "searchParams">) {
  const companyId = await requireCompanyId();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("applications")
    .select(APPLICATION_COLUMNS)
    .eq("company_id", companyId)
    .order("created_at", { ascending: false })
    .overrideTypes<ApplicationRow[], { merge: false }>();

  if (error) return <FormAlert error="Daftar pelamar gagal dimuat. Silakan muat ulang halaman." />;

  const { status } = await searchParams;
  const active = isApplicationStatus(status) ? status : null;
  const rows = active ? data.filter((app) => app.status === active) : data;

  return (
    <>
      <StatusFilter basePath="/dashboard/applications" active={active} counts={countByStatus(data)} />
      <ApplicationsTable applications={rows} showJob />
    </>
  );
}
