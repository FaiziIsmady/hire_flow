import Link from "next/link";

export default function Home() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center px-6 py-24 text-center">
      <h1 className="text-4xl font-bold tracking-tight text-zinc-900">
        HireFlow <span className="text-indigo-600">Lite</span>
      </h1>
      <p className="mt-4 max-w-xl text-lg text-zinc-600">
        Aplikasi SaaS rekrutmen sederhana. Buka lowongan, terima lamaran, dan
        kelola status kandidat dalam satu dashboard untuk setiap perusahaan.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link
          href="/register"
          className="rounded-md bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-indigo-700"
        >
          Daftarkan perusahaan
        </Link>
        <Link
          href="/login"
          className="rounded-md border border-zinc-300 bg-white px-5 py-2.5 text-sm font-medium text-zinc-700 hover:bg-zinc-100"
        >
          Masuk
        </Link>
        <Link
          href="/jobs"
          className="rounded-md px-5 py-2.5 text-sm font-medium text-indigo-600 hover:underline"
        >
          Lihat lowongan &rarr;
        </Link>
      </div>
    </main>
  );
}
