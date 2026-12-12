import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { SUPABASE_KEY, SUPABASE_URL } from "./env";

/**
 * Supabase client untuk Server Component, Server Action, dan Route Handler.
 * Memakai session user yang sedang login (dari cookie), jadi semua query
 * otomatis dibatasi oleh Row Level Security sesuai company user tersebut.
 *
 * Buat client baru di setiap request/fungsi, jangan disimpan di variabel global.
 */
export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient(
    SUPABASE_URL,
    SUPABASE_KEY,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options),
            );
          } catch {
            // Dipanggil dari Server Component (cookie read-only).
            // Aman diabaikan: proxy.ts yang menyegarkan session.
          }
        },
      },
    },
  );
}
