import Link from "next/link";
import { APPLICATION_STATUS_LABELS, applicationDate } from "@/lib/applications";
import { APPLICATION_STATUSES, type Application, type ApplicationStatus, type Job } from "@/lib/types";
import { StatusSelect } from "./status-select";

export type ApplicationRow = Pick<
  Application,
  "id" | "job_id" | "name" | "email" | "phone" | "cv_url" | "status" | "created_at"
> & { job: Pick<Job, "title"> };

export const APPLICATION_COLUMNS =
  "id, job_id, name, email, phone, cv_url, status, created_at, job:jobs!inner(title)";

/** Tab filter status: Semua | Applied | Interview | Accepted | Rejected (+ jumlahnya). */
export function StatusFilter({
  basePath,
  active,
  counts,
}: {
  basePath: string;
  active: ApplicationStatus | null;
  counts: Record<ApplicationStatus | "all", number>;
}) {
  const href = (status: ApplicationStatus | null) => {
    return status ? `${basePath}?status=${status}` : basePath;
  };
  const tabs: { key: ApplicationStatus | null; label: string; count: number }[] = [
    { key: null, label: "Semua", count: counts.all },
    ...APPLICATION_STATUSES.map((status) => ({
      key: status,
      label: APPLICATION_STATUS_LABELS[status],
      count: counts[status],
    })),
  ];

  return (
    <nav aria-label="Filter status" className="flex flex-wrap gap-2">
      {tabs.map((tab) => {
        const current = tab.key === active;
        return (
          <Link
            key={tab.label}
            href={href(tab.key)}
            aria-current={current ? "page" : undefined}
            className={`rounded-full border px-3 py-1 text-sm font-medium ${
              current
                ? "border-indigo-600 bg-indigo-600 text-white"
                : "border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-50"
            }`}
          >
            {tab.label} <span className={current ? "text-indigo-100" : "text-zinc-500"}>({tab.count})</span>
          </Link>
        );
      })}
    </nav>
  );
}

export function countByStatus(rows: Pick<Application, "status">[]) {
  const counts = { all: rows.length, applied: 0, interview: 0, accepted: 0, rejected: 0 };
  for (const row of rows) counts[row.status] += 1;
  return counts;
}

export function ApplicationsTable({
  applications,
  showJob = false,
}: {
  applications: ApplicationRow[];
  showJob?: boolean;
}) {
  if (applications.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-zinc-300 p-8 text-center text-sm text-zinc-600">
        Belum ada pelamar.
      </p>
    );
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white shadow-sm">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-zinc-200 bg-zinc-50 text-zinc-600">
          <tr>
            <th scope="col" className="px-4 py-3 font-medium sm:px-6">Nama</th>
            {showJob && <th scope="col" className="px-4 py-3 font-medium">Lowongan</th>}
            <th scope="col" className="px-4 py-3 font-medium">Kontak</th>
            <th scope="col" className="px-4 py-3 font-medium">CV</th>
            <th scope="col" className="px-4 py-3 font-medium">Tanggal melamar</th>
            <th scope="col" className="px-4 py-3 font-medium sm:px-6">Status</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-zinc-200">
          {applications.map((app) => (
            <tr key={app.id}>
              <th scope="row" className="px-4 py-4 align-top font-medium text-zinc-900 [overflow-wrap:anywhere] sm:px-6">
                {app.name}
              </th>
              {showJob && (
                <td className="px-4 py-4 align-top [overflow-wrap:anywhere]">
                  <Link href={`/dashboard/jobs/${app.job_id}/applications`} className="text-indigo-700 hover:underline">
                    {app.job.title}
                  </Link>
                </td>
              )}
              <td className="px-4 py-4 align-top text-zinc-700">
                <a href={`mailto:${app.email}`} className="block hover:underline [overflow-wrap:anywhere]">{app.email}</a>
                {app.phone && <span className="block text-zinc-500">{app.phone}</span>}
              </td>
              <td className="px-4 py-4 align-top">
                {app.cv_url ? (
                  <a
                    href={`/dashboard/applications/${app.id}/cv`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium text-indigo-700 hover:underline"
                  >
                    Lihat CV
                  </a>
                ) : (
                  <span className="text-zinc-400">-</span>
                )}
              </td>
              <td className="px-4 py-4 align-top whitespace-nowrap text-zinc-600">
                <time dateTime={app.created_at}>{applicationDate.format(new Date(app.created_at))}</time>
              </td>
              <td className="px-4 py-4 align-top sm:px-6">
                <StatusSelect key={app.status} id={app.id} name={app.name} status={app.status} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
