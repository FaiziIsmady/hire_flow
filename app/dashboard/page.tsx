import { Suspense } from "react";
import { getCurrentUser, requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Dashboard | HireFlow Lite" };

// Placeholder dari Anggota 1. Anggota 4 akan mengganti isi halaman ini
// dengan dashboard statistik (lowongan aktif, jumlah pelamar, per status).
export default function DashboardPage() {
  return (
    <Suspense fallback={<p className="text-sm text-zinc-500">Memuat...</p>}>
      <DashboardContent />
    </Suspense>
  );
}

async function DashboardContent() {
  const profile = await requireProfile();
  const user = await getCurrentUser();
  const supabase = await createClient();

  // Tidak ada filter company_id di sini: RLS di database yang membatasi
  // hasilnya hanya untuk company user yang login.
  const [jobs, applications] = await Promise.all([
    supabase.from("jobs").select("id", { count: "exact", head: true }),
    supabase.from("applications").select("id", { count: "exact", head: true }),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-zinc-900">
          Selamat datang, {profile.full_name}
        </h1>
        <p className="mt-1 text-zinc-500">
          Anda masuk sebagai admin <strong>{profile.company.name}</strong>.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Stat label="Total lowongan" value={jobs.count ?? 0} />
        <Stat label="Total pelamar" value={applications.count ?? 0} />
      </div>

      <div className="rounded-xl border border-zinc-200 bg-white p-6 text-sm">
        <h2 className="mb-3 font-semibold text-zinc-900">Info sesi</h2>
        <dl className="grid grid-cols-[max-content_1fr] gap-x-6 gap-y-2">
          <dt className="text-zinc-500">Perusahaan</dt>
          <dd>{profile.company.name}</dd>
          <dt className="text-zinc-500">Company ID</dt>
          <dd className="font-mono text-xs">{profile.company_id}</dd>
          <dt className="text-zinc-500">Nama</dt>
          <dd>{profile.full_name}</dd>
          <dt className="text-zinc-500">Email</dt>
          <dd>{user?.email}</dd>
          <dt className="text-zinc-500">Role</dt>
          <dd className="capitalize">{profile.role}</dd>
        </dl>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-6">
      <div className="text-sm text-zinc-500">{label}</div>
      <div className="mt-1 text-3xl font-semibold text-zinc-900">{value}</div>
    </div>
  );
}
