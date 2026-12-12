import Link from "next/link";
import { RegisterForm } from "./register-form";

export const metadata = { title: "Daftar | HireFlow Lite" };

export default function RegisterPage() {
  return (
    <>
      <h1 className="text-xl font-semibold text-zinc-900">
        Daftarkan perusahaan
      </h1>
      <p className="mb-6 mt-1 text-sm text-zinc-500">
        Buat akun perusahaan baru. Anda akan menjadi admin pertamanya.
      </p>
      <RegisterForm />
      <p className="mt-6 text-center text-sm text-zinc-500">
        Sudah punya akun?{" "}
        <Link href="/login" className="font-medium text-indigo-600 hover:underline">
          Masuk
        </Link>
      </p>
    </>
  );
}
