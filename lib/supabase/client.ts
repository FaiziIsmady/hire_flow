import { createBrowserClient } from "@supabase/ssr";

/**
 * Supabase client untuk Client Component ("use client").
 * Session dibaca dari cookie browser secara otomatis.
 */
export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  );
}
