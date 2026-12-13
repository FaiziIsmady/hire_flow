import type { ApplicationStatus } from "@/lib/types";

/** Bucket Supabase Storage untuk file CV (lihat migrasi *_cv_storage.sql). */
export const CV_BUCKET = "cvs";
export const CV_MAX_BYTES = 2 * 1024 * 1024; // 2 MB, sama dengan batas bucket
export const CV_SIGNED_URL_SECONDS = 60 * 60; // link CV berlaku 1 jam

export const APPLICATION_STATUS_LABELS: Record<ApplicationStatus, string> = {
  applied: "Applied",
  interview: "Interview",
  accepted: "Accepted",
  rejected: "Rejected",
};

export const APPLICATION_STATUS_COLORS: Record<ApplicationStatus, string> = {
  applied: "bg-sky-50 text-sky-800 border-sky-200",
  interview: "bg-amber-50 text-amber-800 border-amber-200",
  accepted: "bg-emerald-50 text-emerald-800 border-emerald-200",
  rejected: "bg-red-50 text-red-800 border-red-200",
};

export function isApplicationStatus(value: unknown): value is ApplicationStatus {
  return (
    value === "applied" ||
    value === "interview" ||
    value === "accepted" ||
    value === "rejected"
  );
}

/** cv_url lama (data seed) berupa link http(s); yang baru berupa path di bucket. */
export function isExternalCvUrl(cvUrl: string) {
  return /^https?:\/\//i.test(cvUrl);
}

export const applicationDate = new Intl.DateTimeFormat("id-ID", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Jakarta",
});
