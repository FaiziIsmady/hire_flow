import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Company, Profile } from "@/lib/types";

/**
 * Helper auth untuk dipakai di Server Component / Server Action.
 * Hasilnya di-cache per request (React cache), jadi aman dipanggil
 * berkali-kali di layout + page tanpa query berulang.
 *
 * Contoh:
 *   const companyId = await requireCompanyId();
 *   const supabase = await createClient();
 *   const { data } = await supabase.from("jobs").select("*");
 *   // RLS otomatis hanya mengembalikan jobs milik companyId
 */

export type CurrentProfile = Profile & { company: Company };

/** User yang sedang login (Supabase Auth), atau null. */
export const getCurrentUser = cache(async () => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user;
});

/** Profile + company user yang sedang login, atau null. */
export const getCurrentProfile = cache(
  async (): Promise<CurrentProfile | null> => {
    const user = await getCurrentUser();
    if (!user) return null;

    const supabase = await createClient();
    const { data, error } = await supabase
      .from("profiles")
      .select("id, company_id, full_name, role, created_at, company:companies(id, name, created_at)")
      .eq("id", user.id)
      .single();

    if (error || !data) return null;
    return data as unknown as CurrentProfile;
  },
);

/** company_id user yang sedang login, atau null kalau belum login. */
export async function getCurrentCompanyId(): Promise<string | null> {
  const profile = await getCurrentProfile();
  return profile?.company_id ?? null;
}

/** Seperti getCurrentCompanyId(), tapi redirect ke /login kalau tidak ada. */
export async function requireCompanyId(): Promise<string> {
  const companyId = await getCurrentCompanyId();
  if (!companyId) redirect("/login");
  return companyId;
}

/** Seperti getCurrentProfile(), tapi redirect ke /login kalau tidak ada. */
export async function requireProfile(): Promise<CurrentProfile> {
  const profile = await getCurrentProfile();
  if (!profile) redirect("/login");
  return profile;
}
