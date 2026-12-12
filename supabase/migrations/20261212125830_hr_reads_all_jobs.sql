begin;

-- Anggota perusahaan dapat membaca katalog lowongan lintas tenant.
-- Policy insert, update, dan delete tetap memeriksa perusahaan pemilik.
drop policy if exists "HR membaca semua lowongan" on public.jobs;
create policy "HR membaca semua lowongan"
  on public.jobs for select to authenticated
  using ((select public.get_my_company_id()) is not null);

-- HR juga dapat melihat nama perusahaan pada katalog, termasuk lowongan Closed.
drop policy if exists "HR membaca perusahaan yang memiliki lowongan" on public.companies;
create policy "HR membaca perusahaan yang memiliki lowongan"
  on public.companies for select to authenticated
  using (
    (select public.get_my_company_id()) is not null
    and exists (
      select 1 from public.jobs j where j.company_id = companies.id
    )
  );

commit;
