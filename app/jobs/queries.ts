import { createPublicClient } from "@/lib/supabase/public";
import type { Company, Job } from "@/lib/types";

export type PublicJob = Pick<Job, "id" | "title" | "description" | "created_at"> & {
  company: Pick<Company, "name">;
};

export function openJobs() {
  return createPublicClient()
    .from("jobs")
    .select("id, title, description, created_at, company:companies!inner(name)")
    .eq("status", "open");
}
