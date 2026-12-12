import type { JobStatus } from "@/lib/types";

export function JobStatusBadge({ status }: { status: JobStatus }) {
  const open = status === "open";
  const color = open ? "bg-emerald-50 text-emerald-800" : "bg-zinc-100 text-zinc-700";

  return (
    <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${color}`}>
      {open ? "Open" : "Closed"}
    </span>
  );
}
