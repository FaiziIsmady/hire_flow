# HireFlow Lite

Aplikasi **SaaS rekrutmen multi-tenant** sederhana: perusahaan membuka lowongan → kandidat melamar → HR mengganti status lamaran. HR dapat melihat katalog lowongan lintas perusahaan, mengelola lowongan perusahaannya, dan mengakses data kandidat perusahaannya.

**Stack:** Next.js 16 (App Router, TypeScript, Tailwind CSS) + Supabase (PostgreSQL, Auth, Row Level Security; region `ap-south-1` Mumbai). Deploy ke VM sendiri (Node.js + PM2 + Nginx).

Dokumen lain:

- [`docs/STRUCTURE.md`](docs/STRUCTURE.md): struktur folder dan file, siapa mengerjakan apa
- [`docs/AUTH_RLS.md`](docs/AUTH_RLS.md): penjelasan auth & multi-tenant (bahan presentasi)
- [`docs/progress.md`](docs/progress.md): status pengerjaan & to-do tim
- [`docs/laporan.md`](docs/laporan.md): draf laporan tugas kelompok

---

## Untuk anggota tim

### 1. Setup lokal

```bash
git clone https://github.com/FaiziIsmady/hire_flow.git
cd hire_flow
npm install
cp .env.example .env.local   # Windows PowerShell: copy .env.example .env.local
```

Isi `.env.local` (`NEXT_PUBLIC_SUPABASE_URL` dan `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`) dari project Supabase tim (minta ke Anggota 1, **jangan di-commit**, jangan dikirim ke grup publik). Lalu:

```bash
npm run dev
```

Buka http://localhost:3000.

### 2. Menjalankan migrasi database (sekali saja per project Supabase)

Tidak perlu install Supabase CLI. Cukup lewat dashboard:

1. Buka Supabase Dashboard → **SQL Editor** → **New query**.
2. Untuk project baru, jalankan `supabase/migrations/0001_init.sql` terlebih dahulu.
3. Jalankan [`20261212125830_hr_reads_all_jobs.sql`](supabase/migrations/20261212125830_hr_reads_all_jobs.sql) agar HR dapat membaca seluruh lowongan. Project yang sudah memiliki skema awal cukup menjalankan file ini.
4. Jalankan [`20261213090000_cv_storage.sql`](supabase/migrations/20261213090000_cv_storage.sql) untuk membuat bucket Storage `cvs` (upload CV pelamar).
5. Untuk demo di project baru, `supabase/seed.sql` dapat dijalankan secara opsional.
6. Pastikan **Authentication → Sign In / Providers → Email → Confirm email** dalam keadaan **OFF**, supaya registrasi langsung bisa login.

Seed membuat 2 akun demo (password sama: `password123`):

| Email | Perusahaan |
| --- | --- |
| `admin@majujaya.test` | PT Maju Jaya (3 lowongan, 5 pelamar) |
| `admin@sinarabadi.test` | CV Sinar Abadi (2 lowongan, 3 pelamar) |

Login bergantian untuk memeriksa bahwa kedua akun bisa membaca katalog yang sama, sedangkan aksi pengelolaan dan data kandidat mengikuti perusahaan aktif.

> Mengubah skema? Buat file migrasi **baru** (mis. `0002_tambah_kolom.sql`), jangan edit `0001_init.sql` yang sudah dijalankan. Kabari tim, lalu jalankan di SQL Editor.

### 3. Helper yang bisa dipakai

**Supabase client** (pilih sesuai tempat kodenya):

| File | Dipakai di | Keterangan |
| --- | --- | --- |
| `lib/supabase/server.ts` → `createClient()` | Server Component, Server Action | Pakai session user login. Paling sering dipakai. |
| `lib/supabase/client.ts` → `createClient()` | Client Component (`"use client"`) | Pakai session user login dari browser. |
| `lib/supabase/public.ts` → `createPublicClient()` | Halaman **publik** (`/jobs`, form lamaran) | Selalu sebagai pengunjung anonim. |

**Helper auth** (`lib/auth.ts`, hanya di server):

```ts
import { getCurrentUser, getCurrentProfile, getCurrentCompanyId, requireCompanyId, requireProfile } from "@/lib/auth";

const user = await getCurrentUser();          // user Supabase Auth atau null
const profile = await getCurrentProfile();    // { id, full_name, role, company_id, company: { id, name } } atau null
const companyId = await getCurrentCompanyId(); // string atau null
const companyId2 = await requireCompanyId();   // string, redirect ke /login kalau belum login
```

**Tipe data**: `lib/types.ts` (`Job`, `Application`, `JobStatus`, `APPLICATION_STATUSES`, dll).

**Komponen form**: `components/form.tsx` (`Field`, `SubmitButton`, `FormAlert`).

### 4. Contoh pemakaian

**Membaca lowongan untuk statistik perusahaan (Anggota 4):**

```tsx
import { createClient } from "@/lib/supabase/server";
import { requireCompanyId } from "@/lib/auth";

const companyId = await requireCompanyId();
const supabase = await createClient();
const { data: jobs } = await supabase
  .from("jobs")
  .select("*")
  .eq("company_id", companyId)
  .order("created_at", { ascending: false });
```

**Membuat lowongan (Server Action, Anggota 2):**

```ts
await supabase.from("jobs").insert({ title, description, status: "open" });
// company_id TIDAK perlu diisi: default-nya get_my_company_id().
```

**Halaman publik lowongan (Anggota 2):**

```ts
import { createPublicClient } from "@/lib/supabase/public";

const supabase = createPublicClient();
const { data } = await supabase
  .from("jobs")
  .select("id, title, description, created_at, company:companies(name)")
  .eq("status", "open");
```

**Form lamaran publik (Anggota 3):**

```ts
const supabase = createPublicClient();
const { error } = await supabase
  .from("applications")
  .insert({ job_id, name, email, phone, cv_url });
// company_id & status diisi otomatis oleh database.
// JANGAN tambahkan .select() setelah insert: publik tidak boleh membaca applications.
```

**Ganti status lamaran (Anggota 3):**

```ts
await supabase.from("applications").update({ status: "interview" }).eq("id", applicationId);
```

**Halaman di bawah `/dashboard`** otomatis wajib login (diatur di `proxy.ts`). Kalau komponen membaca data user/cookie, bungkus dengan `<Suspense>` (project ini memakai `cacheComponents`). Contohnya lihat `app/dashboard/page.tsx`.

### 5. ATURAN WAJIB untuk tabel baru

Setiap tabel yang menyimpan data milik perusahaan **wajib**:

1. Punya kolom `company_id uuid not null references public.companies(id)`.
2. **RLS aktif** dengan policy berbasis `public.get_my_company_id()`.

Template (ganti `nama_tabel`):

```sql
create table public.nama_tabel (
  id          uuid primary key default gen_random_uuid(),
  company_id  uuid not null default public.get_my_company_id()
                references public.companies (id) on delete cascade,
  -- kolom lain...
  created_at  timestamptz not null default now()
);
create index on public.nama_tabel (company_id);

alter table public.nama_tabel enable row level security;

create policy "Member akses data company sendiri"
  on public.nama_tabel for all to authenticated
  using (company_id = public.get_my_company_id())
  with check (company_id = public.get_my_company_id());
```

Tanpa langkah 2, data semua perusahaan bisa saling terlihat.

### 6. Deploy (Anggota 4)

Ringkas (detail di `docs/progress.md`):

1. Di VM: install Node.js 20+, clone repo, buat `.env.local` **sebelum** build (variabel `NEXT_PUBLIC_*` ditanam saat build).
2. `npm ci && npm run build`
3. `pm2 start npm --name hireflow -- start` (port 3000), lalu `pm2 save`.
4. Nginx reverse proxy port 80/443 → `localhost:3000`, dengan `client_max_body_size 5m;` (upload CV hingga 2 MB).
5. Supabase → **Authentication → URL Configuration**: isi **Site URL** dengan domain/IP VM.
