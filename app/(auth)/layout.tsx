import Link from "next/link";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <main className="flex flex-1 items-center justify-center bg-zinc-50 px-4 py-12">
      <div className="w-full max-w-md">
        <Link
          href="/"
          className="mb-6 block text-center text-2xl font-bold text-indigo-600"
        >
          HireFlow Lite
        </Link>
        <div className="rounded-xl border border-zinc-200 bg-white p-8 shadow-sm">
          {children}
        </div>
      </div>
    </main>
  );
}
