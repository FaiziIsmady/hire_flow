import { Suspense } from "react";
import Link from "next/link";
import { LogoutButton } from "@/components/logout-button";
import { requireProfile } from "@/lib/auth";

// Menu dashboard. Anggota lain: tambahkan item di sini saat halamannya jadi.
const NAV = [
  { href: "/dashboard", label: "Dashboard" },
  // { href: "/dashboard/jobs", label: "Lowongan" },        // Anggota 2
  // { href: "/dashboard/applications", label: "Pelamar" }, // Anggota 3
];

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-1 flex-col">
      <header className="border-b border-zinc-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 py-3">
          <div className="flex items-center gap-6">
            <Link href="/dashboard" className="font-bold text-indigo-600">
              HireFlow Lite
            </Link>
            <nav className="flex gap-4 text-sm">
              {NAV.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="text-zinc-600 hover:text-zinc-900"
                >
                  {item.label}
                </Link>
              ))}
            </nav>
          </div>
          <Suspense fallback={<div className="h-8 w-40 animate-pulse rounded bg-zinc-100" />}>
            <UserMenu />
          </Suspense>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-8">
        {children}
      </main>
    </div>
  );
}

async function UserMenu() {
  const profile = await requireProfile();
  return (
    <div className="flex items-center gap-4">
      <div className="text-right text-sm leading-tight">
        <div className="font-medium text-zinc-900">{profile.full_name}</div>
        <div className="text-zinc-500">{profile.company.name}</div>
      </div>
      <LogoutButton />
    </div>
  );
}
