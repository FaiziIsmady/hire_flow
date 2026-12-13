# Progress HireFlow Lite

_Terakhir diperbarui: 13 Des 2026 (Anggota 4)_

**Deadline:** 13 Des 2026 malam. Setiap anggota: centang to-do dan tambah baris di **Log** setelah selesai.

## Status

| Bagian | PIC | Status |
| --- | --- | --- |
| Skema DB, RLS, seed | Anggota 1 | ✅ Selesai & diuji |
| Registrasi, login, logout | Anggota 1 | ✅ Selesai & diuji |
| Proteksi route `/dashboard` | Anggota 1 | ✅ Selesai & diuji (`proxy.ts`) |
| Helper `getCurrentCompanyId()` dll | Anggota 1 | ✅ Selesai (`lib/auth.ts`) |
| Project Supabase tim + migrasi + seed | Anggota 1 | ✅ Selesai (region `ap-south-1` Mumbai) |
| Laporan bab 1, 2, 4.1, 7 | Anggota 1 | ✅ Selesai (`docs/laporan.md`) |
| CRUD lowongan | Anggota 2 | ✅ Selesai & diuji |
| Halaman publik `/jobs` | Anggota 2 | ✅ Selesai & diuji |
| Laporan bab 4.2 dan 4.3 | Anggota 2 | ✅ Selesai (`docs/laporan.md`) |
| Form lamaran + upload CV (Supabase Storage) | Anggota 3 | ✅ Selesai (migrasi storage perlu dijalankan) |
| Daftar kandidat + ganti status | Anggota 3 | ✅ Selesai |
| Dashboard statistik | Anggota 4 | ✅ Selesai |
| Deploy VM (PM2 + Nginx) | Anggota 4 | ✅ Selesai (`http://35.173.136.158/`) |
| Screenshot, laporan final, video | Semua | ⬜ Belum |

## Mulai dari sini (semua anggota)

1. `git pull` di branch `main` (pastikan `feature/auth` sudah di-merge), lalu `npm install`.
2. Minta isi `.env.local` ke Anggota 1 lewat chat pribadi. Isinya 2 baris: `NEXT_PUBLIC_SUPABASE_URL` dan `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
3. `npm run dev` → buka http://localhost:3000 → login dengan akun demo:
   - `admin@majujaya.test` / `password123` (PT Maju Jaya: 3 lowongan, 5 pelamar)
   - `admin@sinarabadi.test` / `password123` (CV Sinar Abadi: 2 lowongan, 3 pelamar)
4. Baca `README.md` bagian **Untuk anggota tim** (contoh kode + aturan `company_id`) dan `docs/STRUCTURE.md` (lokasi file Anda).
5. Buat branch sendiri: `git checkout -b feature/jobs` (Anggota 2), `feature/applications` (Anggota 3), `feature/dashboard` (Anggota 4). Commit, push, lalu buat Pull Request ke `main`.

**Database sudah siap. Jangan jalankan ulang migrasi/seed** kecuali disepakati (seed akan mereset data demo).

**Tidak perlu hardcode `company_id`.** Saat insert lowongan, `company_id` terisi otomatis. Gunakan ID perusahaan dari sesi untuk statistik lowongan karena katalog HR mencakup semua perusahaan.

---

## To-do Anggota 2: Lowongan

**Target:** HR melihat katalog lintas perusahaan dan mengelola lowongan perusahaannya. Publik dapat melihat lowongan yang Open.

### Kode
- [x] `app/dashboard/jobs/page.tsx`: tabel seluruh lowongan (judul, perusahaan, status, tanggal dibuat), tautan detail, serta aksi pengelolaan untuk perusahaan pemilik.
- [x] `app/dashboard/jobs/new/page.tsx` dan `app/dashboard/jobs/[id]/edit/page.tsx`: form judul, deskripsi, dan status.
- [x] `app/dashboard/jobs/actions.ts`: Server Action `saveJob` (tambah dan edit), `deleteJob`, dan `toggleJobStatus`.
- [x] `app/jobs/page.tsx`: daftar lowongan Open dan nama perusahaan, dengan tautan ke `/jobs/[id]`.
- [x] Menu **Lowongan** di dashboard dan tautan **Lihat halaman publik** ke `/jobs`.

### Selesai kalau
- [x] Login PT Maju Jaya → lihat 3 lowongan; tambah 1 → jadi 4; edit & hapus berfungsi.
- [x] Uji RLS lokal: akun kedua perusahaan bisa membaca katalog semua lowongan, dan perubahan lintas perusahaan ditolak.
- [x] Lowongan Closed hilang dari `/jobs` dan halaman detailnya tidak tersedia. Keduanya kembali tersedia setelah lowongan dibuka.
- [x] `/jobs` bisa dibuka tanpa login.

### Laporan
- [x] Bab 4.2 dan 4.3 di `docs/laporan.md`.
- [ ] Koordinasi penulisan bab 4 dengan anggota lain.
- [x] Screenshot no. 7–9 di `docs/screenshots/`, ditampilkan pada Bab 5 laporan.

---

## To-do Anggota 3: Lamaran & Kandidat

**Target:** kandidat bisa melamar tanpa akun; HR melihat kandidat per lowongan dan mengubah statusnya.

### Kode
- [x] Migrasi `supabase/migrations/20261213090000_cv_storage.sql`: bucket private `cvs` (PDF, maks. 2 MB) + policy Storage. **Jalankan sekali di SQL Editor.**
- [x] Formulir lamaran (`app/jobs/[id]/apply-form.tsx`) di halaman detail lowongan publik: nama, email, HP, upload CV PDF.
- [x] Server Action `applyToJob` (`app/jobs/[id]/actions.ts`): validasi, unggah CV ke Storage, insert lamaran.
- [x] `app/dashboard/jobs/[id]/applications/page.tsx`: tabel kandidat per lowongan + filter status.
- [x] `app/dashboard/applications/page.tsx`: semua pelamar perusahaan (menu **Pelamar**).
- [x] Dropdown status (`status-select.tsx`) + Server Action `updateApplicationStatus`.
- [x] Link **Lihat CV** → `/dashboard/applications/[id]/cv` (signed URL 60 detik).
- [x] Tombol **Lihat pelamar** di tabel lowongan dan halaman detail lowongan dashboard.

### Contoh Server Action
```ts
"use server";
import { revalidatePath } from "next/cache";
import { createPublicClient } from "@/lib/supabase/public";
import { createClient } from "@/lib/supabase/server";

// Publik: kandidat melamar
export async function applyToJob(jobId: string, formData: FormData) {
  const supabase = createPublicClient();
  const { error } = await supabase.from("applications").insert({
    job_id: jobId,
    name: String(formData.get("name") ?? "").trim(),
    email: String(formData.get("email") ?? "").trim(),
    phone: String(formData.get("phone") ?? "").trim() || null,
    cv_url: String(formData.get("cv_url") ?? "").trim() || null,
  }); // JANGAN tambah .select(); company_id & status diisi database
  if (error) return { error: "Gagal mengirim lamaran. Lowongan mungkin sudah ditutup." };
  return { message: "Lamaran terkirim!" };
}

// HR: ganti status
export async function updateApplicationStatus(formData: FormData) {
  const supabase = await createClient();
  await supabase
    .from("applications")
    .update({ status: String(formData.get("status")) })
    .eq("id", String(formData.get("id")));
  revalidatePath("/dashboard", "layout");
}
```
Dropdown sederhana tanpa tombol simpan: `<select name="status" defaultValue={app.status} onChange={(e) => e.currentTarget.form?.requestSubmit()}>` di dalam `<form action={updateApplicationStatus}>` (komponen `"use client"`).

### Selesai kalau
- [ ] Buka `/jobs/[id]` tanpa login → kirim lamaran → muncul di daftar kandidat HR perusahaan itu dengan status Applied.
- [ ] Perusahaan lain **tidak** melihat lamaran tersebut.
- [ ] Ganti status lewat dropdown → tersimpan setelah refresh.

### Laporan
- [x] Bab 4.4 & 4.5, bab 6, dan tabel uji 7.2.
- [ ] Screenshot no. 10–11.

---

## To-do Anggota 4: Dashboard & Deployment

**Target:** dashboard angka ringkas; aplikasi online di VM; koordinasi video.

### Kode
- [x] Ganti isi `DashboardContent` di `app/dashboard/page.tsx` (pertahankan `<Suspense>` & `requireProfile()`):
  - lowongan aktif: `supabase.from("jobs").select("id", { count: "exact", head: true }).eq("company_id", companyId).eq("status", "open")`
  - total pelamar: `supabase.from("applications").select("id", { count: "exact", head: true })`
  - per status: query yang sama + `.eq("status", "applied" | "interview" | "accepted" | "rejected")` (jalankan paralel dengan `Promise.all`)
- [x] Boleh hapus kotak "Info sesi" kalau sudah tidak perlu.

### Deploy
- [x] Buat VM Ubuntu (usahakan region dekat Mumbai/Singapura). Ikuti **Langkah deploy VM** di bawah.
- [ ] Supabase → **Authentication → URL Configuration** → **Site URL** = `http://35.173.136.158`.
- [x] Uji di VM: login demo (`admin@majujaya.test` & `admin@sinarabadi.test`), logout, halaman publik `/jobs`.
- [x] Deploy ulang setelah semua PR di-merge ke `main`.

### Selesai kalau
- [x] PT Maju Jaya: lowongan aktif 2, total pelamar 5, applied 2, interview 1, accepted 1, rejected 1 (data seed).
- [x] Aplikasi bisa dibuka dari HP/laptop lain lewat IP/domain VM (`http://35.173.136.158/`).

### Laporan & video
- [x] Bab 3 (diagram arsitektur: Browser → Nginx → Next.js/PM2 di VM → Supabase) — tinggal isi region/tipe instance VM AWS EC2.
- [x] Bab 4.6, bab 8 (kesimpulan).
- [x] Screenshot no. 4 (`dashboard-majujaya.png`) & no. 5 (`dashboard-sinarabadi.png`).
- [ ] Screenshot no. 12 (`deploy.png` dengan address bar browser menampilkan `http://35.173.136.158/`).
- [ ] Koordinasi video 10 menit (saran urutan: konsep SaaS & arsitektur → demo register/login → isolasi data 2 perusahaan → lowongan → lamaran publik → ganti status → dashboard → deployment).

---

## Langkah deploy VM (Ubuntu)

```bash
# 1. Node.js 20+ dan tools
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs nginx git
sudo npm install -g pm2

# 2. Aplikasi
git clone https://github.com/FaiziIsmady/hire_flow.git && cd hire_flow
nano .env.local          # isi 2 variabel Supabase SEBELUM build
npm ci
npm run build
pm2 start npm --name hireflow -- start
pm2 save && pm2 startup  # jalankan perintah yang dicetak pm2 startup

# 3. Nginx: /etc/nginx/sites-available/default, di dalam blok server { ... }:
#   client_max_body_size 5m;   # WAJIB: default Nginx 1 MB, upload CV bisa 2 MB
#   location / {
#     proxy_pass http://localhost:3000;
#     proxy_set_header Host $host;
#     proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
#     proxy_set_header X-Forwarded-Proto $scheme;
#   }
sudo nginx -t && sudo systemctl reload nginx
```

Update aplikasi: `git pull && npm ci && npm run build && pm2 restart hireflow`.
Buka port 80 (dan 443 kalau pakai HTTPS) di firewall/security group VM.

## Catatan teknis penting

- **Next.js 16**: `middleware.ts` sekarang bernama `proxy.ts`. Konsep di tutorial lama tetap berlaku.
- **`cacheComponents` aktif**: komponen yang membaca cookie, data user, atau mengambil data dari Supabase harus dibungkus `<Suspense>`. Polanya: `page.tsx` merender `<Suspense><IsiHalaman /></Suspense>`, dan query ada di `IsiHalaman`. Contoh: `app/dashboard/page.tsx`. Kalau `npm run build` error soal "uncached data outside of Suspense", ini penyebabnya.
- **`params` di route dinamis** (`[id]`) berupa Promise: `const { id } = await params;` (lakukan di dalam komponen yang dibungkus Suspense).
- **Halaman publik** pakai `createPublicClient()`, bukan `createClient()` dari server.
- **Konfirmasi email** sudah OFF di Supabase, jadi registrasi langsung bisa login.
- Supabase free tier **berhenti otomatis setelah ±1 minggu tidak dipakai**. Buka dashboard Supabase sebelum demo/rekam video.
- Ubah skema = file migrasi baru (`supabase/migrations/0002_...sql`), kabari tim, jalankan di SQL Editor.
- Sebelum PR: jalankan `npm run build` dan `npm run lint`, pastikan tidak error.

## Log

- **12 Des 2026** (Anggota 1): fondasi auth & multi-tenant di branch `feature/auth`: Supabase client, skema + RLS + seed, register/login/logout, proxy, helper, dashboard placeholder, dokumentasi.
- **12 Des 2026** (Anggota 1): project Supabase tim dibuat (region `ap-south-1` Mumbai), migrasi + seed dijalankan, konfirmasi email OFF. RLS diuji lewat API: publik hanya melihat 4 lowongan open & tidak bisa membaca lamaran; PT Maju Jaya 3 lowongan/5 pelamar; CV Sinar Abadi 2 lowongan/3 pelamar; edit lintas perusahaan ditolak.
- **12 Des 2026** (Anggota 1): uji manual di browser lulus: login kedua akun demo, registrasi perusahaan baru (dashboard kosong), logout, `/dashboard` tanpa login diarahkan ke `/login`.
- **13 Des 2026** (Anggota 3): form lamaran + upload CV ke Supabase Storage (bucket private `cvs`), daftar kandidat per lowongan & menu Pelamar, dropdown status, Bab 4.4, 4.5, 6. Build & lint lulus.
- **12 Des 2026** (Anggota 2): CRUD lowongan, daftar dan detail publik, Bab 4.2–4.3, serta screenshot 7–9 selesai. Build produksi, lint, dan pengujian browser dengan dua akun demo lulus.
- **13 Des 2026** (Anggota 4): implementasi dashboard statistik di `app/dashboard/page.tsx` (lowongan aktif, total pelamar, dan jumlah per status secara paralel), penulisan Bab 3 (diagram arsitektur + ERD), Bab 4.6, dan Bab 8 di `docs/laporan.md`. Build & lint lulus.
- **13 Des 2026** (Anggota 4): deploy ke AWS EC2 (`http://35.173.136.158/`), pengujian online lulus (landing page, `/jobs`, login/logout kedua akun demo, isolasi data), dan screenshot 4–5 ditambahkan ke laporan.
