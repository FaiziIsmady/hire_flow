# Progress HireFlow Lite

_Terakhir diperbarui: 12 Des 2026 (Anggota 1)_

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
| CRUD lowongan | Anggota 2 | ⬜ Belum |
| Halaman publik `/jobs` | Anggota 2 | ⬜ Belum |
| Form lamaran | Anggota 3 | ⬜ Belum |
| Daftar kandidat + ganti status | Anggota 3 | ⬜ Belum |
| Dashboard statistik | Anggota 4 | ⬜ Belum (placeholder sudah ada) |
| Deploy VM (PM2 + Nginx) | Anggota 4 | ⬜ Belum |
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

**Tidak perlu hardcode `company_id`.** Query biasa saja: RLS otomatis hanya mengembalikan data perusahaan yang login. Saat insert lowongan, `company_id` terisi otomatis.

---

## To-do Anggota 2: Lowongan

**Target:** HR bisa mengelola lowongan perusahaannya; publik bisa melihat lowongan yang Open.

### Kode
- [ ] `app/dashboard/jobs/page.tsx`: tabel lowongan (judul, status, tanggal dibuat) + tombol **Tambah**, **Edit**, **Hapus**.
- [ ] `app/dashboard/jobs/new/page.tsx` dan `app/dashboard/jobs/[id]/edit/page.tsx`: form judul, deskripsi (textarea), status (open/closed).
- [ ] `app/dashboard/jobs/actions.ts`: Server Action `createJob`, `updateJob`, `deleteJob`, `toggleJobStatus` (lihat contoh di bawah).
- [ ] `app/jobs/page.tsx` (publik): daftar lowongan open + nama perusahaan, pakai `createPublicClient()`. Tiap item link ke `/jobs/[id]` (halaman detail dibuat Anggota 3).
- [ ] Tambahkan menu di `NAV` (`app/dashboard/layout.tsx`): `{ href: "/dashboard/jobs", label: "Lowongan" }` dan link **"Lihat halaman publik"** ke `/jobs` (supaya HR bisa melihat tampilan kandidat).

### Contoh Server Action
```ts
"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function createJob(formData: FormData) {
  const supabase = await createClient();
  const { error } = await supabase.from("jobs").insert({
    title: String(formData.get("title") ?? "").trim(),
    description: String(formData.get("description") ?? "").trim(),
    status: formData.get("status") === "closed" ? "closed" : "open",
  }); // company_id terisi otomatis
  if (error) throw new Error(error.message);
  revalidatePath("/dashboard/jobs");
  redirect("/dashboard/jobs");
}
```

### Selesai kalau
- [ ] Login PT Maju Jaya → lihat 3 lowongan; tambah 1 → jadi 4; edit & hapus berfungsi.
- [ ] Login CV Sinar Abadi → lowongan PT Maju Jaya **tidak** terlihat.
- [ ] Ubah lowongan ke Closed → hilang dari `/jobs`.
- [ ] `/jobs` bisa dibuka tanpa login.

### Laporan
- [ ] Bab 4.2 & 4.3 di `docs/laporan.md`, dan koordinasi penulisan bab 4 secara keseluruhan.
- [ ] Screenshot no. 7–9 (lihat tabel bab 5).

---

## To-do Anggota 3: Lamaran & Kandidat

**Target:** kandidat bisa melamar tanpa akun; HR melihat kandidat per lowongan dan mengubah statusnya.

### Kode
- [ ] `app/jobs/[id]/page.tsx` (publik): detail lowongan + form lamaran (nama, email, no. HP, link CV). Pakai `createPublicClient()`.
- [ ] Server Action `applyToJob` (lihat contoh). Tampilkan pesan sukses "Lamaran terkirim". Kalau lowongan sudah Closed, insert akan ditolak database → tampilkan "Lowongan sudah ditutup".
- [ ] `app/dashboard/jobs/[id]/applications/page.tsx`: tabel kandidat untuk satu lowongan (nama, email, HP, link CV yang bisa diklik, status, tanggal).
- [ ] Dropdown status pakai `APPLICATION_STATUSES` dari `lib/types.ts`, Server Action `updateApplicationStatus`.
- [ ] Koordinasi dengan Anggota 2: tambahkan tombol **"Lihat pelamar"** di tabel lowongan dashboard yang menuju halaman kandidat.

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
- [ ] Bab 4.4 & 4.5, dan bab 6 (pilihan teknologi; draf tabel & alternatif sudah ada, tinggal dilengkapi).
- [ ] Screenshot no. 10–11.

---

## To-do Anggota 4: Dashboard & Deployment

**Target:** dashboard angka ringkas; aplikasi online di VM; koordinasi video.

### Kode
- [ ] Ganti isi `DashboardContent` di `app/dashboard/page.tsx` (pertahankan `<Suspense>` & `requireProfile()`):
  - lowongan aktif: `supabase.from("jobs").select("id", { count: "exact", head: true }).eq("status", "open")`
  - total pelamar: `supabase.from("applications").select("id", { count: "exact", head: true })`
  - per status: query yang sama + `.eq("status", "applied" | "interview" | "accepted" | "rejected")` (jalankan paralel dengan `Promise.all`)
- [ ] Boleh hapus kotak "Info sesi" kalau sudah tidak perlu.

### Deploy
- [ ] Buat VM Ubuntu (usahakan region dekat Mumbai/Singapura). Ikuti **Langkah deploy VM** di bawah.
- [ ] Supabase → **Authentication → URL Configuration** → **Site URL** = `http://<IP-atau-domain-VM>`.
- [ ] Uji di VM: login demo, register, logout.
- [ ] Deploy ulang setelah semua PR di-merge ke `main`.

### Selesai kalau
- [ ] PT Maju Jaya: lowongan aktif 2, total pelamar 5, applied 2, interview 1, accepted 1, rejected 1 (data seed).
- [ ] Aplikasi bisa dibuka dari HP/laptop lain lewat IP/domain VM.

### Laporan & video
- [ ] Bab 3 (diagram arsitektur: Browser → Nginx → Next.js/PM2 di VM → Supabase) dan isi provider/region VM.
- [ ] Bab 4.6, bab 8 (kesimpulan), screenshot no. 12.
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
