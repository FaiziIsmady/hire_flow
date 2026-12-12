import { createClient as createSupabaseClient } from "@supabase/supabase-js";

/**
 * Supabase client ANONIM (tanpa session), untuk halaman PUBLIK:
 *   - daftar lowongan publik (/jobs)
 *   - form lamaran kandidat
 *
 * Kenapa terpisah? Kalau HR yang sedang login membuka /jobs memakai client
 * server biasa, RLS akan memperlakukannya sebagai "user perusahaan", bukan
 * "pengunjung publik". Client ini selalu dianggap pengunjung (role anon).
 *
 * Catatan: role anon TIDAK boleh membaca applications, jadi saat insert
 * lamaran jangan pakai `.select()` setelah `.insert()`.
 */
export function createPublicClient() {
  return createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
}
