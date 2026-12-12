// Tipe data sesuai skema di supabase/migrations/0001_init.sql.
// Kalau menambah kolom/tabel, update juga file ini.

export type JobStatus = "open" | "closed";
export type ApplicationStatus = "applied" | "interview" | "accepted" | "rejected";

export const JOB_STATUSES: JobStatus[] = ["open", "closed"];
export const APPLICATION_STATUSES: ApplicationStatus[] = [
  "applied",
  "interview",
  "accepted",
  "rejected",
];

export type Company = {
  id: string;
  name: string;
  created_at: string;
};

export type Profile = {
  id: string; // = auth.users.id
  company_id: string;
  full_name: string;
  role: "admin" | "member";
  created_at: string;
};

export type Job = {
  id: string;
  company_id: string;
  title: string;
  description: string;
  status: JobStatus;
  created_at: string;
};

export type Application = {
  id: string;
  company_id: string;
  job_id: string;
  name: string;
  email: string;
  phone: string | null;
  cv_url: string | null;
  status: ApplicationStatus;
  created_at: string;
};
