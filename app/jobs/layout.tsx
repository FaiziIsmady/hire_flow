import Link from "next/link";

export default function PublicJobsLayout({ children }: LayoutProps<"/jobs">) {
  return (
    <div className="flex flex-1 flex-col bg-zinc-50">
      <header className="border-b border-zinc-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-6 py-4">
          <Link href="/" className="font-bold text-zinc-900">
            HireFlow <span className="text-indigo-600">Lite</span>
          </Link>
          <Link href="/login" className="text-sm font-medium text-indigo-700 hover:underline">Masuk sebagai HR</Link>
        </div>
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 px-6 py-10 sm:py-14">{children}</main>
    </div>
  );
}
