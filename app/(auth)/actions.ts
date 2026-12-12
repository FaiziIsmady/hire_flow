"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type AuthFormState = {
  error?: string;
  message?: string;
} | null;

function field(formData: FormData, name: string) {
  return String(formData.get(name) ?? "").trim();
}

// Hanya izinkan redirect ke path internal (mencegah open redirect).
function safeNext(next: string) {
  return next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard";
}

export async function login(
  _prev: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const email = field(formData, "email");
  const password = String(formData.get("password") ?? "");
  const next = safeNext(field(formData, "next"));

  if (!email || !password) {
    return { error: "Email dan password wajib diisi." };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    if (error.code === "email_not_confirmed") {
      return { error: "Email belum dikonfirmasi. Cek inbox Anda." };
    }
    return { error: "Email atau password salah." };
  }

  redirect(next);
}

export async function register(
  _prev: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const companyName = field(formData, "company_name");
  const fullName = field(formData, "full_name");
  const email = field(formData, "email");
  const password = String(formData.get("password") ?? "");

  if (!companyName || !fullName || !email || !password) {
    return { error: "Semua kolom wajib diisi." };
  }
  if (password.length < 6) {
    return { error: "Password minimal 6 karakter." };
  }

  const supabase = await createClient();
  // Metadata ini dibaca trigger handle_new_user() di database untuk
  // membuat company baru + profile admin pertamanya.
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { company_name: companyName, full_name: fullName } },
  });

  if (error) {
    if (error.code === "user_already_exists") {
      return { error: "Email sudah terdaftar. Silakan login." };
    }
    if (error.code === "weak_password") {
      return { error: "Password terlalu lemah." };
    }
    return { error: `Registrasi gagal: ${error.message}` };
  }

  // Supabase tidak mengembalikan error untuk email yang sudah terdaftar
  // bila konfirmasi email aktif; identities kosong menandakan hal itu.
  if (data.user && data.user.identities?.length === 0) {
    return { error: "Email sudah terdaftar. Silakan login." };
  }

  if (!data.session) {
    return {
      message:
        "Registrasi berhasil. Cek email Anda untuk konfirmasi, lalu login.",
    };
  }

  redirect("/dashboard");
}

export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
