import Link from "next/link";

export default function JobNotFound() {
  return (
    <div className="mx-auto max-w-2xl rounded-xl border border-zinc-200 bg-white p-8 shadow-sm">
      <h1 className="text-2xl font-semibold text-zinc-900">Lowongan tidak tersedia</h1>
      <p className="mt-2 text-zinc-600">Lowongan ini mungkin sudah ditutup atau dihapus.</p>
      <Link href="/jobs" className="mt-5 inline-block text-sm font-medium text-indigo-700 hover:underline">
        Lihat lowongan terbuka
      </Link>
    </div>
  );
}
