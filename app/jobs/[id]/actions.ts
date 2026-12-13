"use server";

import { CV_BUCKET, CV_MAX_BYTES } from "@/lib/applications";
import { isJobId } from "@/lib/jobs";
import { createPublicClient } from "@/lib/supabase/public";

export type ApplyFormValues = { name: string; email: string; phone: string };

export type ApplyState = {
  error?: string;
  message?: string;
  values?: ApplyFormValues;
} | null;

const CLOSED = "Lowongan sudah ditutup atau tidak tersedia lagi.";

function text(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

/**
 * Publik: kandidat melamar tanpa akun.
 * 1. Validasi input + file CV (PDF, maks. 2 MB).
 * 2. Unggah CV ke Supabase Storage (bucket private "cvs", folder = id lowongan).
 * 3. Insert ke tabel applications. company_id & status diisi database.
 *
 * Semua akses memakai client anonim, sehingga aturan RLS untuk publik berlaku:
 * hanya boleh mengunggah/melamar ke lowongan yang masih open.
 */
export async function applyToJob(
  jobId: string,
  _previousState: ApplyState,
  formData: FormData,
): Promise<ApplyState> {
  const values: ApplyFormValues = {
    name: text(formData, "name").slice(0, 200),
    email: text(formData, "email").slice(0, 200),
    phone: text(formData, "phone").slice(0, 30),
  };
  const fail = (error: string): ApplyState => ({ error, values });

  if (!isJobId(jobId)) return fail(CLOSED);
  if (!values.name) return fail("Nama lengkap wajib diisi.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) return fail("Format email tidak valid.");
  if (values.phone && !/^[0-9+\-\s()]{6,30}$/.test(values.phone)) {
    return fail("Nomor HP hanya boleh berisi angka, spasi, +, -, dan tanda kurung.");
  }

  const cv = formData.get("cv");
  if (!(cv instanceof File) || cv.size === 0) return fail("File CV wajib diunggah.");
  if (cv.size > CV_MAX_BYTES) return fail("Ukuran file CV maksimal 2 MB.");
  const bytes = new Uint8Array(await cv.arrayBuffer());
  // Cek isi file, bukan hanya ekstensi: file PDF selalu diawali "%PDF".
  const isPdf = bytes.length > 4 && String.fromCharCode(...bytes.subarray(0, 4)) === "%PDF";
  if (!isPdf) return fail("File CV harus berformat PDF.");

  const supabase = createPublicClient();

  // Cek dulu supaya pesan jelas dan tidak ada file yatim kalau lowongan sudah ditutup.
  const { data: job, error: jobError } = await supabase
    .from("jobs")
    .select("id")
    .eq("id", jobId)
    .eq("status", "open")
    .maybeSingle();
  if (jobError) return fail("Lamaran gagal dikirim. Silakan coba lagi.");
  if (!job) return fail(CLOSED);

  const path = `${jobId}/${crypto.randomUUID()}.pdf`;
  const { error: uploadError } = await supabase.storage
    .from(CV_BUCKET)
    .upload(path, bytes, { contentType: "application/pdf", upsert: false });
  if (uploadError) {
    console.error("Upload CV gagal:", uploadError.message);
    return fail("CV gagal diunggah. Silakan coba lagi.");
  }

  // JANGAN tambahkan .select(): publik tidak boleh membaca applications.
  const { error } = await supabase.from("applications").insert({
    job_id: jobId,
    name: values.name,
    email: values.email,
    phone: values.phone || null,
    cv_url: path,
  });
  if (error) {
    console.error("Insert lamaran gagal:", error.message);
    return fail("Lamaran gagal dikirim. Lowongan mungkin sudah ditutup.");
  }

  return { message: "Lamaran terkirim! Tim HR akan menghubungi Anda melalui email." };
}
