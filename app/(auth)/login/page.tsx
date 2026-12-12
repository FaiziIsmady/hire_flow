import { Suspense } from "react";
import Link from "next/link";
import { LoginForm } from "./login-form";

export const metadata = { title: "Login | HireFlow Lite" };

export default function LoginPage() {
  return (
    <>
      <h1 className="text-xl font-semibold text-zinc-900">Masuk</h1>
      <p className="mb-6 mt-1 text-sm text-zinc-500">
        Masuk ke dashboard rekrutmen perusahaan Anda.
      </p>
      <Suspense>
        <LoginForm />
      </Suspense>
      <p className="mt-6 text-center text-sm text-zinc-500">
        Belum punya akun?{" "}
        <Link href="/register" className="font-medium text-indigo-600 hover:underline">
          Daftarkan perusahaan
        </Link>
      </p>
    </>
  );
}
