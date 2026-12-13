import { NextResponse } from "next/server";
import { CV_BUCKET, isExternalCvUrl } from "@/lib/applications";
import { getCurrentCompanyId } from "@/lib/auth";
import { isJobId } from "@/lib/jobs";
import { createClient } from "@/lib/supabase/server";

/**
 * GET /dashboard/applications/<id>/cv
 * Membuka CV pelamar. File ada di bucket PRIVATE, jadi server membuat
 * signed URL yang hanya berlaku 60 detik lalu mengarahkan browser ke sana.
 * RLS (tabel + storage) memastikan HR hanya bisa membuka CV perusahaannya.
 */
export async function GET(_request: Request, { params }: RouteContext<"/dashboard/applications/[id]/cv">) {
  const { id } = await params;
  const companyId = await getCurrentCompanyId();
  if (!companyId) return new NextResponse("Silakan login terlebih dahulu.", { status: 401 });
  if (!isJobId(id)) return new NextResponse("CV tidak ditemukan.", { status: 404 });

  const supabase = await createClient();
  const { data: application } = await supabase
    .from("applications")
    .select("cv_url")
    .eq("id", id)
    .eq("company_id", companyId)
    .maybeSingle();

  const cvUrl = application?.cv_url;
  if (!cvUrl) return new NextResponse("CV tidak ditemukan.", { status: 404 });
  if (isExternalCvUrl(cvUrl)) return NextResponse.redirect(cvUrl);

  const { data, error } = await supabase.storage.from(CV_BUCKET).createSignedUrl(cvUrl, 60);
  if (error || !data) return new NextResponse("CV tidak dapat dibuka.", { status: 404 });
  return NextResponse.redirect(data.signedUrl);
}
