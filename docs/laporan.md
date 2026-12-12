# Laporan Tugas Kelompok: HireFlow Lite

> **Status draf.** Bagian bertanda ✅ sudah ditulis. Bagian bertanda 📝 TODO diisi anggota yang bertanggung jawab. Hapus catatan TODO sebelum dikumpulkan.

**Mata kuliah:** _(isi)_
**Kelompok:** _(isi)_

| No | Nama | NPM | Peran |
| --- | --- | --- | --- |
| 1 | _(isi)_ | _(isi)_ | Auth & Multi-tenant |
| 2 | _(isi)_ | _(isi)_ | Lowongan |
| 3 | _(isi)_ | _(isi)_ | Lamaran & Kandidat |
| 4 | _(isi)_ | _(isi)_ | Dashboard & Deployment |

**Tautan:** Repositori: https://github.com/FaiziIsmady/hire_flow · Aplikasi: _(URL/IP VM)_ · Video: _(link YouTube/Drive)_

---

## 1. Latar Belakang ✅ (Anggota 1)

Proses rekrutmen di banyak perusahaan kecil dan menengah masih dikelola secara manual: lowongan disebar lewat media sosial, lamaran masuk ke email atau formulir yang terpisah-pisah, dan status kandidat dicatat di spreadsheet. Cara ini menyulitkan HR untuk mengetahui berapa pelamar yang masuk, sudah sampai tahap mana setiap kandidat, dan lowongan mana yang masih aktif. Data juga mudah tercecer dan sulit dibagikan antaranggota tim.

Di sisi lain, membangun dan memelihara sistem rekrutmen sendiri (server, basis data, keamanan, pembaruan) membutuhkan biaya dan tenaga TI yang umumnya tidak dimiliki perusahaan kecil. Karena itu, model **Software as a Service (SaaS)** menjadi solusi yang tepat: perusahaan cukup mendaftar dan langsung memakai aplikasi lewat browser, tanpa memikirkan infrastruktur.

**HireFlow Lite** adalah prototipe aplikasi SaaS rekrutmen yang menyederhanakan alur inti rekrutmen:

> perusahaan membuka lowongan → kandidat melamar → HR mengelola status kandidat.

Satu aplikasi dipakai bersama oleh banyak perusahaan, tetapi data setiap perusahaan tetap terpisah dan aman.

### 1.1 Tujuan

1. Menyediakan aplikasi rekrutmen berbasis web yang dapat dipakai banyak perusahaan sekaligus (multi-tenant).
2. Memungkinkan perusahaan mendaftar sendiri (*self-service sign up*) dan langsung menggunakan aplikasi.
3. Menjamin isolasi data antarperusahaan di tingkat basis data.
4. Menjalankan aplikasi di atas infrastruktur cloud.

### 1.2 Ruang Lingkup Prototipe

Termasuk: registrasi perusahaan, login/logout, CRUD lowongan (Open/Closed), halaman lowongan publik, formulir lamaran (nama, email, no. HP, link CV), daftar kandidat per lowongan dengan perubahan status (Applied → Interview → Accepted/Rejected), dan dashboard ringkas.

Tidak termasuk (pengembangan selanjutnya): verifikasi email saat registrasi (dimatikan di prototipe; versi produksi memakai layanan email seperti Resend/SendGrid), upload file CV, profil perusahaan, status Draft, detail kandidat, pencarian/filter, tampilan kanban, tahap Screening, jadwal interview, catatan & penilaian, riwayat status, grafik per tahap, dan statistik per lowongan.

---

## 2. Konsep SaaS dan Penerapannya ✅ (Anggota 1)

### 2.1 Apa itu SaaS

*Software as a Service* (SaaS) adalah model penyediaan perangkat lunak di mana aplikasi dijalankan oleh penyedia di atas infrastruktur cloud dan diakses pengguna melalui internet, biasanya lewat browser. Pengguna tidak perlu menginstal, mengelola server, atau melakukan pembaruan; semuanya ditangani penyedia. Contoh SaaS yang umum: Gmail, Google Docs, Slack, dan Zoom.

Dalam model layanan cloud, SaaS adalah lapisan teratas:

| Model | Yang dikelola penyedia | Yang dikelola pengguna | Contoh |
| --- | --- | --- | --- |
| IaaS | Server, jaringan, penyimpanan | OS, runtime, aplikasi, data | AWS EC2, GCP Compute Engine |
| PaaS | + OS, runtime, basis data | Aplikasi & data | Supabase, Heroku |
| **SaaS** | **Seluruh tumpukan termasuk aplikasi** | **Hanya data & penggunaan** | **HireFlow Lite** |

HireFlow Lite sendiri merupakan **SaaS** bagi perusahaan pelanggannya, dan dibangun dengan memanfaatkan **PaaS** (Supabase untuk basis data dan autentikasi) serta **IaaS** (VM untuk menjalankan aplikasi web).

### 2.2 Karakteristik SaaS pada HireFlow Lite

| Karakteristik SaaS | Penerapan di HireFlow Lite |
| --- | --- |
| Diakses lewat internet/browser | Aplikasi web Next.js, cukup buka URL |
| *Self-service sign up* | Perusahaan mendaftar sendiri di halaman `/register`; akun perusahaan dan admin pertama dibuat otomatis |
| **Multi-tenancy** | Satu aplikasi dan satu basis data dipakai semua perusahaan; data dipisahkan dengan `company_id` |
| Keamanan & isolasi data | Row Level Security (RLS) PostgreSQL membatasi akses per perusahaan di tingkat basis data |
| Dikelola terpusat oleh penyedia | Pembaruan aplikasi cukup di-deploy sekali ke server dan langsung berlaku untuk semua pelanggan |
| Berjalan di cloud | Basis data & auth di Supabase (cloud), aplikasi di VM cloud |
| Skalabel | Penambahan pelanggan baru tidak memerlukan server/basis data baru, cukup baris baru di tabel `companies` |

### 2.3 Multi-tenancy

*Tenant* adalah satu pelanggan SaaS; dalam HireFlow Lite, satu tenant = satu perusahaan. Ada tiga pendekatan umum multi-tenancy:

1. **Database per tenant:** isolasi paling kuat, tetapi mahal dan rumit dikelola.
2. **Schema per tenant:** satu database, schema terpisah per tenant.
3. **Shared database, shared schema:** semua tenant berbagi tabel yang sama, dibedakan dengan kolom penanda tenant.

HireFlow Lite memakai pendekatan **ketiga** karena paling hemat biaya dan paling sederhana untuk dikembangkan serta diskalakan. Setiap tabel data (`profiles`, `jobs`, `applications`) memiliki kolom `company_id` yang menunjuk ke tabel `companies`.

Kelemahan pendekatan ini adalah risiko data bocor antar-tenant bila ada query yang lupa memfilter `company_id`. Risiko tersebut ditangani dengan **Row Level Security (RLS)**:

- Fungsi `get_my_company_id()` mengambil `company_id` user yang sedang login berdasarkan token autentikasinya.
- Setiap tabel memiliki *policy* yang hanya mengizinkan akses ke baris dengan `company_id = get_my_company_id()`.
- Karena aturan ini dijalankan oleh PostgreSQL sendiri, data tetap terisolasi walaupun ada kesalahan di kode aplikasi.

Pengunjung publik (kandidat, tanpa login) hanya diizinkan membaca lowongan berstatus *open* dan mengirim lamaran; mereka tidak dapat membaca data lamaran siapa pun.

### 2.4 Alur Registrasi Tenant dan Autentikasi

1. Calon pelanggan mengisi nama perusahaan, nama, email, dan password di `/register`.
2. Aplikasi memanggil Supabase Auth (`signUp`) dengan nama perusahaan dan nama lengkap sebagai metadata.
3. *Trigger* basis data `handle_new_user()` otomatis membuat baris baru di `companies` dan `profiles` (sebagai admin) dalam satu transaksi.
4. User langsung masuk ke dashboard perusahaannya.
5. Sesi disimpan sebagai cookie; `proxy.ts` (middleware Next.js) memeriksa sesi di setiap request dan mengalihkan pengunjung yang belum login dari halaman `/dashboard` ke `/login`.

---

## 3. Arsitektur Sistem 📝 TODO (Anggota 4)

> Gambar diagram arsitektur (draw.io/Excalidraw) lalu sisipkan di sini. Draf komponen:

```
[Browser HR] ─┐
              ├─ HTTPS ─► [Nginx (VM)] ─► [Next.js app via PM2 (VM)] ─► [Supabase]
[Browser      │                              - halaman & Server Action      - PostgreSQL + RLS
 Kandidat] ───┘                              - proxy.ts (cek sesi)          - Supabase Auth
```

- **Klien:** browser HR (dashboard) dan kandidat (halaman publik).
- **Server aplikasi:** VM _(provider/region)_, Nginx sebagai reverse proxy, PM2 menjalankan Next.js.
- **Backend-as-a-Service:** Supabase (berjalan di atas AWS, region `ap-south-1` Mumbai, paket Free/Nano): PostgreSQL, Auth, RLS.

### 3.1 Skema Basis Data

```
companies (id, name, created_at)
   │1
   ├──< profiles (id = auth.users.id, company_id, full_name, role, created_at)
   ├──< jobs (id, company_id, title, description, status open|closed, created_at)
   │       │1
   └──< applications (id, company_id, job_id, name, email, phone, cv_url,
                      status applied|interview|accepted|rejected, created_at)
```

📝 _(Anggota 4: boleh ganti dengan ERD gambar.)_

---

## 4. Fitur dan Penjelasan Aplikasi 📝 TODO (Anggota 2)

### 4.1 Registrasi, Login, Logout ✅ (Anggota 1)

- **Registrasi perusahaan** (`/register`): membuat tenant baru + akun admin pertama.
- **Login** (`/login`) dan **logout** (tombol "Keluar" di header dashboard).
- Halaman `/dashboard/*` hanya bisa diakses setelah login.
- Data yang terlihat di dashboard hanya milik perusahaan user tersebut.

### 4.2 Manajemen Lowongan 📝 (Anggota 2)
### 4.3 Halaman Lowongan Publik 📝 (Anggota 2)
### 4.4 Formulir Lamaran 📝 (Anggota 3)
### 4.5 Daftar Kandidat & Status 📝 (Anggota 3)
### 4.6 Dashboard 📝 (Anggota 4)

---

## 5. Screenshot Aplikasi 📝 TODO (semua)

> Simpan gambar di `docs/screenshots/` lalu sisipkan: `![Login](screenshots/login.png)`

- [ ] Landing page
- [ ] Registrasi perusahaan
- [ ] Login
- [ ] Dashboard (PT Maju Jaya) dan Dashboard (CV Sinar Abadi): bukti isolasi data
- [ ] Daftar & form lowongan
- [ ] Halaman lowongan publik
- [ ] Form lamaran
- [ ] Daftar kandidat + dropdown status

---

## 6. Pilihan Teknologi dan Alasannya 📝 TODO (Anggota 3, draf awal di bawah)

| Teknologi | Peran | Alasan |
| --- | --- | --- |
| **Next.js 16** (App Router, TypeScript) | Frontend + backend (Server Components & Server Actions) | Satu framework untuk UI dan logika server; tidak perlu API terpisah; TypeScript mengurangi bug |
| **Tailwind CSS** | Styling | Cepat membuat UI rapi tanpa menulis CSS terpisah |
| **Supabase PostgreSQL** | Basis data relasional | Relasi company–job–application cocok dengan model relasional; PostgreSQL mendukung RLS untuk multi-tenant |
| **Supabase Auth** | Autentikasi | Login email/password siap pakai, password di-hash, terintegrasi langsung dengan RLS lewat `auth.uid()` |
| **Row Level Security** | Isolasi data tenant | Keamanan multi-tenant dijamin di tingkat basis data |
| **VM + Node.js + PM2 + Nginx** | Hosting aplikasi | Kontrol penuh atas server (IaaS); PM2 menjaga proses tetap hidup; Nginx sebagai reverse proxy & HTTPS |
| **GitHub** | Version control & kolaborasi | Kerja paralel lewat branch dan pull request |

Alternatif yang dipertimbangkan: _(Anggota 3: mis. Firebase/MongoDB [NoSQL], Laravel/Express, Vercel)_ dan alasan tidak dipilih.

---

## 7. Kesimpulan 📝 TODO

## 8. Pembagian Tugas

| Anggota | Kontribusi |
| --- | --- |
| 1 | Autentikasi, multi-tenant (RLS), skema basis data, seed data, helper; laporan bab 1–2 |
| 2 | CRUD lowongan, halaman publik; laporan bab 4 |
| 3 | Form lamaran, daftar kandidat & status; laporan bab 6 |
| 4 | Dashboard, deployment VM; laporan bab 3; koordinator video |
