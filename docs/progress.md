# Progress HireFlow Lite

_Terakhir diperbarui: 12 Des 2026 (Anggota 1)_

**Deadline:** 13 Des 2026 malam. Setiap anggota: update file ini setelah selesai mengerjakan bagian Anda.

## Status

| Bagian | PIC | Status |
| --- | --- | --- |
| Skema DB, RLS, seed | Anggota 1 | ✅ Selesai (`supabase/`) |
| Registrasi, login, logout | Anggota 1 | ✅ Selesai |
| Proteksi route `/dashboard` | Anggota 1 | ✅ Selesai (`proxy.ts`) |
| Helper `getCurrentCompanyId()` dll | Anggota 1 | ✅ Selesai (`lib/auth.ts`) |
| Laporan bab 1–2 (latar belakang, konsep SaaS) | Anggota 1 | ✅ Selesai (`docs/laporan.md`) |
| CRUD lowongan | Anggota 2 | ⬜ Belum |
| Halaman publik `/jobs` | Anggota 2 | ⬜ Belum |
| Form lamaran | Anggota 3 | ⬜ Belum |
| Daftar kandidat + ganti status | Anggota 3 | ⬜ Belum |
| Dashboard statistik | Anggota 4 | ⬜ Belum (placeholder ada) |
| Deploy VM (PM2 + Nginx) | Anggota 4 | ⬜ Belum |
| Screenshot, laporan final, video | Semua | ⬜ Belum |

## Mulai dari sini

1. Baca `README.md` bagian **Untuk anggota tim** (setup, helper, contoh kode, aturan `company_id`).
2. Struktur folder & lokasi file Anda: `docs/STRUCTURE.md`.
3. Minta isi `.env.local` ke Anggota 1.
4. Migrasi & seed dijalankan sekali oleh Anggota 1 di project Supabase tim. Anggota lain **tidak perlu** menjalankannya lagi.
5. Login demo: `admin@majujaya.test` / `password123` atau `admin@sinarabadi.test` / `password123`.
6. Buat branch sendiri dari `main`: `git checkout -b feature/jobs` (dst.), lalu buat Pull Request.

> Tidak perlu hardcode `company_id` lagi. Auth sudah jadi, jadi pakai `requireCompanyId()` atau langsung query: RLS yang menyaring.

## To-do per anggota

### Anggota 2: Lowongan
- [ ] `app/dashboard/jobs/page.tsx`: tabel lowongan company (judul, status, tanggal) + tombol tambah/edit/hapus
- [ ] Form tambah & edit (title, description, status open/closed) via Server Action → `supabase.from("jobs").insert/update/delete`
- [ ] Setelah mutasi: `revalidatePath("/dashboard/jobs")`
- [ ] `app/jobs/page.tsx` (publik): daftar lowongan open + nama perusahaan, pakai `createPublicClient()`
- [ ] Tambahkan menu "Lowongan" di `NAV` (`app/dashboard/layout.tsx`)
- [ ] Laporan bab 4

### Anggota 3: Lamaran & Kandidat
- [ ] `app/jobs/[id]/page.tsx` (publik): detail lowongan + form lamaran (nama, email, no HP, link CV), pakai `createPublicClient()`. **Tanpa `.select()` setelah insert.**
- [ ] Halaman kandidat per lowongan, mis. `app/dashboard/jobs/[id]/applications/page.tsx`
- [ ] Dropdown status (`APPLICATION_STATUSES` dari `lib/types.ts`) → Server Action `update({ status })`
- [ ] Tambahkan menu di `NAV` bila perlu
- [ ] Laporan bab 6 (draf tabel sudah ada)

### Anggota 4: Dashboard & Deployment
- [ ] Ganti isi `app/dashboard/page.tsx`: lowongan aktif (`status = 'open'`), total pelamar, jumlah per status. Contoh hitung: `supabase.from("applications").select("id", { count: "exact", head: true }).eq("status", "interview")`
- [ ] Deploy VM (langkah di bawah)
- [ ] Supabase → Authentication → URL Configuration → Site URL = `http://<IP-atau-domain>`
- [ ] Laporan bab 3 (diagram arsitektur), koordinasi video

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

- **Next.js 16**: `middleware.ts` sekarang bernama `proxy.ts`. Tutorial lama yang menyebut middleware tetap berlaku konsepnya.
- **`cacheComponents` aktif**: komponen yang membaca cookie/data user harus di dalam `<Suspense>`. Contoh: `app/dashboard/page.tsx`.
- **Halaman publik** pakai `createPublicClient()`, bukan `createClient()` dari server, supaya HR yang sedang login tetap melihat halaman publik apa adanya.
- **Email konfirmasi** di Supabase harus OFF (Authentication → Providers → Email) agar registrasi langsung bisa login.
- Supabase free tier **berhenti otomatis setelah ±1 minggu tidak dipakai**. Buka dashboard Supabase sebelum demo/rekam video.
- Ubah skema = file migrasi baru (`0002_...sql`), kabari tim.

## Log

- **12 Des 2026** (Anggota 1): fondasi auth & multi-tenant di branch `feature/auth`: Supabase client, skema + RLS + seed, register/login/logout, proxy, helper, dashboard placeholder, dokumentasi.
- **12 Des 2026** (Anggota 1): project Supabase tim dibuat (region `ap-south-1` Mumbai), migrasi + seed sudah dijalankan, konfirmasi email OFF. RLS sudah diuji: publik hanya melihat 4 lowongan open & tidak bisa membaca lamaran; PT Maju Jaya melihat 3 lowongan/5 pelamar; CV Sinar Abadi 2 lowongan/3 pelamar; edit lintas perusahaan ditolak.
