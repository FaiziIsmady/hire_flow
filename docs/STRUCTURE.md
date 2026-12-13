# Struktur Direktori HireFlow Lite

```
hire_flow/
├── app/                          # Halaman (Next.js App Router). Folder = URL.
│   ├── layout.tsx                # Layout root (font, <html>, metadata)
│   ├── page.tsx                  # Landing page "/"
│   ├── globals.css               # Tailwind CSS
│   │
│   ├── (auth)/                   # [Anggota 1] Grup route auth. "(auth)" tidak muncul di URL.
│   │   ├── layout.tsx            #   Tampilan kartu di tengah untuk login/register
│   │   ├── actions.ts            #   Server Action: login, register, logout
│   │   ├── login/                #   /login
│   │   │   ├── page.tsx
│   │   │   └── login-form.tsx
│   │   └── register/             #   /register
│   │       ├── page.tsx
│   │       └── register-form.tsx
│   │
│   ├── dashboard/                # Area HR, WAJIB LOGIN (dilindungi proxy.ts)
│   │   ├── layout.tsx            #   [Anggota 1] Header: menu, nama user & company, tombol keluar
│   │   ├── page.tsx              #   /dashboard. [Anggota 4] ganti dengan statistik
│   │   ├── jobs/                 #   [Anggota 2] Katalog dan pengelolaan lowongan
│   │   │                         #     page.tsx (daftar), [id]/page.tsx (detail), new/, [id]/edit/, actions.ts
│   │   │   └── [id]/applications/ #   [Anggota 3] /dashboard/jobs/[id]/applications: kandidat per lowongan
│   │   └── applications/         #   [Anggota 3] /dashboard/applications: semua pelamar perusahaan
│   │       ├── actions.ts        #     Server Action updateApplicationStatus
│   │       ├── applications-table.tsx # tabel kandidat + tab filter status (dipakai 2 halaman)
│   │       ├── status-select.tsx #     dropdown status (client component)
│   │       └── [id]/cv/route.ts  #     buka CV: signed URL Supabase Storage
│   │
│   └── jobs/                     # Halaman PUBLIK, tanpa login
│       ├── page.tsx              #   [Anggota 2] /jobs, daftar lowongan open
│       └── [id]/                 #   [Anggota 2] detail lowongan
│           ├── page.tsx
│           ├── apply-form.tsx    #   [Anggota 3] form lamaran + upload CV
│           └── actions.ts        #   [Anggota 3] Server Action applyToJob
│
├── components/                   # Komponen UI yang dipakai ulang
│   ├── form.tsx                  #   Field, SubmitButton, FormAlert
│   └── logout-button.tsx         #   Tombol keluar
│
├── lib/                          # Kode non-UI
│   ├── applications.ts           #   [Anggota 3] label/warna status, konstanta bucket CV
│   ├── auth.ts                   #   getCurrentUser, getCurrentProfile, getCurrentCompanyId, require*
│   ├── types.ts                  #   Tipe TypeScript sesuai tabel database
│   └── supabase/
│       ├── server.ts             #   Client untuk server (session user login)
│       ├── client.ts             #   Client untuk browser ("use client")
│       ├── public.ts             #   Client anonim untuk halaman publik
│       └── proxy.ts              #   Logika refresh session & proteksi route
│
├── proxy.ts                      # "Middleware" Next.js 16 (namanya sekarang proxy)
│
├── supabase/
│   ├── migrations/
│   │   ├── 0001_init.sql         #   Skema tabel, fungsi, trigger, RLS
│   │   ├── 20261212125830_hr_reads_all_jobs.sql # Akses baca katalog untuk HR
│   │   └── 20261213090000_cv_storage.sql # Bucket Storage CV + policy
│   └── seed.sql                  #   Data demo 2 perusahaan
│
├── docs/
│   ├── STRUCTURE.md              #   File ini
│   ├── AUTH_RLS.md               #   Penjelasan auth & RLS (bahan presentasi)
│   ├── progress.md               #   Status pengerjaan & to-do tim
│   └── laporan.md                #   Draf laporan
│
├── public/                       # File statis (gambar, ikon)
├── .env.example                  # Contoh variabel lingkungan (salin ke .env.local)
├── next.config.ts                # Konfigurasi Next.js
└── package.json                  # Dependensi & script npm
```

## Aturan singkat

- **Halaman HR** taruh di bawah `app/dashboard/…`: otomatis wajib login.
- **Halaman publik** taruh di luar `dashboard` (mis. `app/jobs/…`) dan pakai `createPublicClient()`.
- **Server Action** per fitur taruh di `actions.ts` dalam folder fiturnya (contoh: `app/dashboard/jobs/actions.ts`).
- Setelah menambah halaman dashboard, tambahkan menunya di array `NAV` pada `app/dashboard/layout.tsx`.
- Perubahan database: file migrasi baru di `supabase/migrations/` (nomor urut berikutnya).
- Jangan commit `.env.local`.

## Alur request singkat

```
Browser ──► proxy.ts (cek & segarkan session, lindungi /dashboard)
        ──► app/... (Server Component / Server Action)
        ──► lib/supabase/server.ts ──► Supabase (PostgreSQL + RLS)
```
