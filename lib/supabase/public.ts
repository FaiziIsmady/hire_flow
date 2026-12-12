import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { SUPABASE_KEY, SUPABASE_URL } from "./env";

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
    SUPABASE_URL,
    SUPABASE_KEY,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
}
