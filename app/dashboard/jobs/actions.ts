"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireCompanyId } from "@/lib/auth";
import { isJobId } from "@/lib/jobs";
import { createClient } from "@/lib/supabase/server";
import type { JobStatus } from "@/lib/types";

export type JobActionState = { error: string } | null;

const NOT_FOUND = "Lowongan tidak ditemukan atau sudah dihapus.";

function finish(id: string, result: "created" | "updated" | "deleted" | "opened" | "closed"): never {
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/jobs");
  revalidatePath(`/dashboard/jobs/${id}`);
  revalidatePath(`/dashboard/jobs/${id}/edit`);
  revalidatePath("/jobs");
  revalidatePath(`/jobs/${id}`);
  redirect(`/dashboard/jobs?result=${result}`);
}

export async function saveJob(
  id: string | null,
  _previousState: JobActionState,
  formData: FormData,
): Promise<JobActionState> {
  const companyId = await requireCompanyId();
  if (id !== null && !isJobId(id)) return { error: NOT_FOUND };

  const titleInput = formData.get("title");
  const descriptionInput = formData.get("description");
  const status = formData.get("status");
  const title = typeof titleInput === "string" ? titleInput.trim() : "";
  if (!title) return { error: "Judul lowongan wajib diisi." };
  if (status !== "open" && status !== "closed") {
    return { error: "Pilih status Open atau Closed." };
  }

  const description = typeof descriptionInput === "string" ? descriptionInput.trim() : "";
  const values = { title, description, status };
  const supabase = await createClient();

  if (id === null) {
    // PostgreSQL mengisi company_id dari sesi pengguna.
    const { data, error } = await supabase.from("jobs").insert(values).select("id").single();
    if (error) return { error: "Lowongan gagal ditambahkan. Silakan coba lagi." };
    finish(data.id, "created");
  }

  const { data, error } = await supabase
    .from("jobs")
    .update(values)
    .eq("id", id)
    .eq("company_id", companyId)
    .select("id")
    .maybeSingle();

  if (error) return { error: "Perubahan gagal disimpan. Silakan coba lagi." };
  if (!data) return { error: NOT_FOUND };
  finish(data.id, "updated");
}

export async function toggleJobStatus(id: string, currentStatus: JobStatus): Promise<JobActionState> {
  const companyId = await requireCompanyId();
  if (!isJobId(id)) return { error: NOT_FOUND };
  if (currentStatus !== "open" && currentStatus !== "closed") {
    return { error: "Status lowongan tidak valid." };
  }

  const status = currentStatus === "open" ? "closed" : "open";
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("jobs")
    .update({ status })
    .eq("id", id)
    .eq("company_id", companyId)
    .eq("status", currentStatus)
    .select("id")
    .maybeSingle();

  if (error) return { error: "Status gagal diubah. Silakan coba lagi." };
  if (!data) return { error: "Lowongan sudah berubah atau dihapus. Muat ulang halaman." };
  finish(data.id, status === "open" ? "opened" : "closed");
}

export async function deleteJob(id: string): Promise<JobActionState> {
  const companyId = await requireCompanyId();
  if (!isJobId(id)) return { error: NOT_FOUND };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("jobs")
    .delete()
    .eq("id", id)
    .eq("company_id", companyId)
    .select("id")
    .maybeSingle();

  if (error) return { error: "Lowongan gagal dihapus. Silakan coba lagi." };
  if (!data) return { error: NOT_FOUND };
  finish(data.id, "deleted");
}
