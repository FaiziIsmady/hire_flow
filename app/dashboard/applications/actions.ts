"use server";

import { revalidatePath } from "next/cache";
import { isApplicationStatus } from "@/lib/applications";
import { requireCompanyId } from "@/lib/auth";
import { isJobId } from "@/lib/jobs";
import { createClient } from "@/lib/supabase/server";

export type StatusActionResult = { error: string } | null;

/** HR: ganti status lamaran (applied → interview → accepted/rejected). */
export async function updateApplicationStatus(id: string, status: string): Promise<StatusActionResult> {
  const companyId = await requireCompanyId();
  if (!isJobId(id)) return { error: "Lamaran tidak ditemukan." };
  if (!isApplicationStatus(status)) return { error: "Status tidak valid." };

  const supabase = await createClient();
  // RLS sudah membatasi ke company sendiri; filter company_id = lapisan kedua.
  const { data, error } = await supabase
    .from("applications")
    .update({ status })
    .eq("id", id)
    .eq("company_id", companyId)
    .select("id, job_id")
    .maybeSingle();

  if (error) return { error: "Status gagal disimpan. Silakan coba lagi." };
  if (!data) return { error: "Lamaran tidak ditemukan atau sudah dihapus." };

  revalidatePath("/dashboard", "layout");
  return null;
}
