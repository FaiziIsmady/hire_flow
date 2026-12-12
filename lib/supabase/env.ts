// Satu tempat untuk membaca konfigurasi Supabase dari .env.local.
// Menerima nama variabel baru (PUBLISHABLE_KEY, dari tombol "Connect" di
// Supabase) maupun nama lama (ANON_KEY). Keduanya sama-sama kunci publik.
//
// Catatan: process.env.NEXT_PUBLIC_* harus ditulis lengkap seperti ini
// supaya Next.js bisa menanamkannya ke kode browser saat build.

export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;

export const SUPABASE_KEY = (process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)!;
