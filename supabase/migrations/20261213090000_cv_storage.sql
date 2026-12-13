-- =====================================================================
-- HireFlow Lite - Penyimpanan CV di Supabase Storage (Anggota 3)
--
-- Cara menjalankan: Supabase Dashboard -> SQL Editor -> New query ->
-- paste seluruh isi file ini -> Run. Aman dijalankan ulang.
--
-- Desain:
--   - Bucket PRIVATE "cvs": file tidak bisa dibuka lewat URL publik.
--   - Path file: <job_id>/<uuid>.pdf. Folder pertama = id lowongan, dipakai
--     policy untuk menentukan perusahaan pemilik file.
--   - Pelamar (anon) hanya boleh MENGUNGGAH ke folder lowongan yang masih
--     open. Tidak bisa membaca, menimpa, atau menghapus file.
--   - HR hanya boleh MEMBACA/MENGHAPUS CV pada lowongan perusahaannya.
--     Aplikasi membuat signed URL berumur pendek untuk membuka CV.
--   - Kolom applications.cv_url menyimpan path file di bucket (bukan URL
--     publik). Nilai lama berupa link http(s) (data seed) tetap didukung.
-- =====================================================================

begin;

-- 1. Bucket: maksimal 2 MB, hanya PDF ---------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('cvs', 'cvs', false, 2097152, array['application/pdf'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- 2. Policy storage.objects -------------------------------------------
drop policy if exists "Publik mengunggah CV ke lowongan open" on storage.objects;
create policy "Publik mengunggah CV ke lowongan open"
  on storage.objects for insert to anon
  with check (
    bucket_id = 'cvs'
    and exists (
      select 1 from public.jobs j
      where j.id::text = (storage.foldername(name))[1]
        and j.status = 'open'
    )
  );

drop policy if exists "HR membaca CV lowongan company sendiri" on storage.objects;
create policy "HR membaca CV lowongan company sendiri"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'cvs'
    and exists (
      select 1 from public.jobs j
      where j.id::text = (storage.foldername(name))[1]
        and j.company_id = (select public.get_my_company_id())
    )
  );

drop policy if exists "HR menghapus CV lowongan company sendiri" on storage.objects;
create policy "HR menghapus CV lowongan company sendiri"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'cvs'
    and exists (
      select 1 from public.jobs j
      where j.id::text = (storage.foldername(name))[1]
        and j.company_id = (select public.get_my_company_id())
    )
  );

comment on column public.applications.cv_url is
  'Path file CV di bucket Storage "cvs" (<job_id>/<uuid>.pdf), atau link http(s) lama.';

commit;
