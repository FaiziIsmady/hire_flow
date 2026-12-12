-- =====================================================================
-- HireFlow Lite - 0001_init.sql
-- Skema dasar multi-tenant + Row Level Security (RLS).
--
-- Cara menjalankan: Supabase Dashboard -> SQL Editor -> New query ->
-- paste seluruh isi file ini -> Run. Jalankan SEKALI per project.
--
-- Prinsip multi-tenant: setiap tabel data punya kolom company_id, dan
-- RLS memastikan user hanya bisa melihat/mengubah baris milik company-nya.
-- =====================================================================


-- ---------------------------------------------------------------------
-- 1. TABEL
-- ---------------------------------------------------------------------

-- Tenant (perusahaan pelanggan SaaS)
create table public.companies (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (length(trim(name)) > 0),
  created_at  timestamptz not null default now()
);

-- Data user aplikasi. id = auth.users.id (akun login dari Supabase Auth)
create table public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  company_id  uuid not null references public.companies (id) on delete cascade,
  full_name   text not null,
  role        text not null default 'admin' check (role in ('admin', 'member')),
  created_at  timestamptz not null default now()
);
create index profiles_company_id_idx on public.profiles (company_id);


-- ---------------------------------------------------------------------
-- 2. FUNGSI get_my_company_id()
-- Mengembalikan company_id milik user yang sedang login (null kalau anon).
-- SECURITY DEFINER: berjalan dengan hak pemilik fungsi, sehingga bisa
-- membaca profiles tanpa terkena RLS (mencegah policy saling memanggil
-- tanpa henti / infinite recursion).
-- ---------------------------------------------------------------------
create or replace function public.get_my_company_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select company_id from public.profiles where id = auth.uid()
$$;

revoke execute on function public.get_my_company_id() from public;
grant execute on function public.get_my_company_id() to anon, authenticated;


-- Lowongan. company_id otomatis terisi company user yang login.
create table public.jobs (
  id           uuid primary key default gen_random_uuid(),
  company_id   uuid not null default public.get_my_company_id()
                 references public.companies (id) on delete cascade,
  title        text not null check (length(trim(title)) > 0),
  description  text not null default '',
  status       text not null default 'open' check (status in ('open', 'closed')),
  created_at   timestamptz not null default now()
);
create index jobs_company_id_idx on public.jobs (company_id);
create index jobs_status_idx on public.jobs (status);

-- Lamaran. company_id otomatis disalin dari job (lihat trigger di bawah).
create table public.applications (
  id          uuid primary key default gen_random_uuid(),
  company_id  uuid not null references public.companies (id) on delete cascade,
  job_id      uuid not null references public.jobs (id) on delete cascade,
  name        text not null check (length(trim(name)) > 0),
  email       text not null check (position('@' in email) > 1),
  phone       text,
  cv_url      text,  -- link CV (Google Drive, dll), bukan upload file
  status      text not null default 'applied'
                check (status in ('applied', 'interview', 'accepted', 'rejected')),
  created_at  timestamptz not null default now()
);
create index applications_company_id_idx on public.applications (company_id);
create index applications_job_id_idx on public.applications (job_id);


-- ---------------------------------------------------------------------
-- 3. TRIGGER
-- ---------------------------------------------------------------------

-- 3a. Registrasi: saat akun baru dibuat di auth.users (supabase.auth.signUp
-- dengan metadata company_name & full_name), otomatis buat company baru
-- dan profile admin pertamanya. Satu transaksi: kalau gagal, signup batal.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_company_name text := nullif(trim(new.raw_user_meta_data ->> 'company_name'), '');
  v_full_name    text := coalesce(
                           nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
                           split_part(new.email, '@', 1));
  v_company_id   uuid;
begin
  -- User tanpa company_name (mis. dibuat manual dari dashboard Supabase)
  -- tidak dibuatkan company; user itu tidak akan bisa akses data apa pun.
  if v_company_name is null then
    return new;
  end if;

  insert into public.companies (name)
  values (v_company_name)
  returning id into v_company_id;

  insert into public.profiles (id, company_id, full_name, role)
  values (new.id, v_company_id, v_full_name, 'admin');

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();


-- 3b. Lamaran: company_id diambil dari job, bukan dari input pelamar,
-- supaya pelamar tidak bisa "menitipkan" lamaran ke company lain.
-- Status lamaran baru selalu 'applied'.
create or replace function public.set_application_defaults()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    select j.company_id into new.company_id
    from public.jobs j
    where j.id = new.job_id;

    if new.company_id is null then
      raise exception 'Lowongan tidak ditemukan';
    end if;

    -- HR boleh membuat lamaran dengan status lain; publik (anon) selalu 'applied'.
    if coalesce(auth.jwt() ->> 'role', '') = 'anon' then
      new.status := 'applied';
    end if;
  else
    -- UPDATE: company_id dan job_id tidak boleh dipindah.
    new.company_id := old.company_id;
    new.job_id := old.job_id;
  end if;

  return new;
end;
$$;

create trigger applications_set_defaults
  before insert or update on public.applications
  for each row execute function public.set_application_defaults();


-- ---------------------------------------------------------------------
-- 4. HAK AKSES TABEL (GRANT)
-- Izin dasar agar tabel bisa diakses lewat Data API. Ditulis eksplisit
-- supaya tetap jalan walau opsi "Grant API access to new tables
-- automatically" dimatikan. Siapa boleh melihat baris MANA tetap diatur RLS.
-- ---------------------------------------------------------------------
grant usage on schema public to anon, authenticated;

grant select, update                 on public.companies    to authenticated;
grant select, update                 on public.profiles     to authenticated;
grant select, insert, update, delete on public.jobs         to authenticated;
grant select, insert, update, delete on public.applications to authenticated;

grant select on public.companies    to anon;
grant select on public.jobs         to anon;
grant insert on public.applications to anon;


-- ---------------------------------------------------------------------
-- 5. ROW LEVEL SECURITY
-- Tanpa policy yang cocok, query otomatis ditolak / hasilnya kosong.
-- ---------------------------------------------------------------------
alter table public.companies    enable row level security;
alter table public.profiles     enable row level security;
alter table public.jobs         enable row level security;
alter table public.applications enable row level security;

-- companies --------------------------------------------------------------
create policy "Member membaca company sendiri"
  on public.companies for select to authenticated
  using (id = public.get_my_company_id());

create policy "Member mengubah company sendiri"
  on public.companies for update to authenticated
  using (id = public.get_my_company_id())
  with check (id = public.get_my_company_id());

-- Publik boleh melihat nama company yang punya lowongan open
-- (untuk ditampilkan di halaman lowongan publik).
create policy "Publik membaca company yang punya lowongan open"
  on public.companies for select to anon
  using (exists (
    select 1 from public.jobs j
    where j.company_id = companies.id and j.status = 'open'
  ));
-- INSERT/DELETE company tidak dibuka; company dibuat lewat trigger registrasi.

-- profiles ---------------------------------------------------------------
create policy "Member membaca profile satu company"
  on public.profiles for select to authenticated
  using (company_id = public.get_my_company_id());

create policy "User mengubah profile sendiri"
  on public.profiles for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid() and company_id = public.get_my_company_id());

-- jobs -------------------------------------------------------------------
create policy "Member membaca lowongan company sendiri"
  on public.jobs for select to authenticated
  using (company_id = public.get_my_company_id());

create policy "Member membuat lowongan company sendiri"
  on public.jobs for insert to authenticated
  with check (company_id = public.get_my_company_id());

create policy "Member mengubah lowongan company sendiri"
  on public.jobs for update to authenticated
  using (company_id = public.get_my_company_id())
  with check (company_id = public.get_my_company_id());

create policy "Member menghapus lowongan company sendiri"
  on public.jobs for delete to authenticated
  using (company_id = public.get_my_company_id());

-- Publik (anon) hanya boleh membaca lowongan yang open.
-- Sengaja hanya untuk role anon: user yang login TIDAK ikut melihat lowongan
-- open company lain di dashboard. Halaman publik memakai createPublicClient().
create policy "Publik membaca lowongan open"
  on public.jobs for select to anon
  using (status = 'open');

-- applications -----------------------------------------------------------
create policy "Member membaca lamaran company sendiri"
  on public.applications for select to authenticated
  using (company_id = public.get_my_company_id());

create policy "Member menambah lamaran company sendiri"
  on public.applications for insert to authenticated
  with check (company_id = public.get_my_company_id());

create policy "Member mengubah lamaran company sendiri"
  on public.applications for update to authenticated
  using (company_id = public.get_my_company_id())
  with check (company_id = public.get_my_company_id());

create policy "Member menghapus lamaran company sendiri"
  on public.applications for delete to authenticated
  using (company_id = public.get_my_company_id());

-- Publik boleh melamar, tapi hanya ke lowongan yang masih open.
-- Publik TIDAK punya policy select, jadi tidak bisa membaca lamaran siapa pun.
create policy "Publik melamar ke lowongan open"
  on public.applications for insert to anon
  with check (exists (
    select 1 from public.jobs j
    where j.id = job_id and j.status = 'open'
  ));
