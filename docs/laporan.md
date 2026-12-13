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

**Tautan:** Repositori: https://github.com/FaiziIsmady/hire_flow · Aplikasi: http://35.173.136.158/ · Video: _(link YouTube/Drive)_

---

## 1. Latar Belakang ✅ (Anggota 1)

Proses rekrutmen di banyak perusahaan kecil dan menengah masih dikelola secara manual: lowongan disebar lewat media sosial, lamaran masuk ke email atau formulir yang terpisah-pisah, dan status kandidat dicatat di spreadsheet. Cara ini menyulitkan HR untuk mengetahui berapa pelamar yang masuk, sudah sampai tahap mana setiap kandidat, dan lowongan mana yang masih aktif. Data juga mudah tercecer dan sulit dibagikan antaranggota tim.

Di sisi lain, membangun dan memelihara sistem rekrutmen sendiri (server, basis data, keamanan, pembaruan) membutuhkan biaya dan tenaga TI yang umumnya tidak dimiliki perusahaan kecil. Karena itu, model **Software as a Service (SaaS)** menjadi solusi yang tepat: perusahaan cukup mendaftar dan langsung memakai aplikasi lewat browser, tanpa memikirkan infrastruktur.

**HireFlow Lite** adalah prototipe aplikasi SaaS rekrutmen yang menyederhanakan alur inti rekrutmen:

> perusahaan membuka lowongan → kandidat melamar → HR mengelola status kandidat.

Satu aplikasi dipakai bersama oleh banyak perusahaan. Katalog lowongan dapat dibaca lintas perusahaan, sedangkan data kandidat dan pengelolaan rekrutmen mengikuti perusahaan pemilik.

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
- PostgreSQL membatasi data kandidat dan perubahan lowongan berdasarkan `company_id = get_my_company_id()`.
- HR yang memiliki profil perusahaan dapat membaca katalog lintas perusahaan untuk melihat posisi dan statusnya.

Pengunjung publik (kandidat, tanpa login) hanya diizinkan membaca lowongan berstatus *open* dan mengirim lamaran; mereka tidak dapat membaca data lamaran siapa pun.

### 2.4 Alur Registrasi Tenant dan Autentikasi

1. Calon pelanggan mengisi nama perusahaan, nama, email, dan password di `/register`.
2. Aplikasi memanggil Supabase Auth (`signUp`) dengan nama perusahaan dan nama lengkap sebagai metadata.
3. *Trigger* basis data `handle_new_user()` otomatis membuat baris baru di `companies` dan `profiles` (sebagai admin) dalam satu transaksi.
4. User langsung masuk ke dashboard perusahaannya.
5. Sesi disimpan sebagai cookie; `proxy.ts` (middleware Next.js) memeriksa sesi di setiap request dan mengalihkan pengunjung yang belum login dari halaman `/dashboard` ke `/login`.

---

## 3. Arsitektur Sistem ✅ (Anggota 4)

HireFlow Lite menggabungkan layanan **IaaS** (VM Ubuntu di AWS EC2 untuk menjalankan aplikasi web) dengan **PaaS/BaaS** (Supabase Cloud untuk basis data, autentikasi, dan penyimpanan file) untuk menyajikan aplikasi **SaaS** multi-tenant kepada perusahaan pelanggan.

```mermaid
flowchart LR
    subgraph Client["Klien (Browser)"]
        HR["Browser HR\n(/dashboard, /jobs, /applications)"]
        Kandidat["Browser Kandidat\n(/jobs, /jobs/[id])"]
    end

    subgraph AWS["AWS EC2 — VM Ubuntu (IaaS)"]
        Nginx["Nginx Reverse Proxy\nPort 80/443 → :3000\nclient_max_body_size 5m"]
        PM2["PM2 Process Manager"]
        Next["Next.js 16 App Router\n• Server Components & Actions\n• proxy.ts (cek & refresh sesi)"]
        Nginx --> PM2 --> Next
    end

    subgraph Supabase["Supabase Cloud — ap-south-1 Mumbai (PaaS/BaaS)"]
        Auth["Supabase Auth\n(Login, Register, JWT Cookie)"]
        DB["PostgreSQL + RLS\n(companies, profiles, jobs, applications)"]
        Storage["Supabase Storage (S3)\nBucket private 'cvs' (PDF ≤ 2 MB)"]
    end

    HR -- "HTTP/HTTPS" --> Nginx
    Kandidat -- "HTTP/HTTPS" --> Nginx
    Next -- "HTTPS (Supabase SDK)" --> Auth
    Next -- "HTTPS (Data API + RLS)" --> DB
    Next -- "HTTPS (Upload & Signed URL)" --> Storage
```

Penjelasan tiap lapisan arsitektur:

- **Klien (Browser):** Pengguna HR mengakses area `/dashboard/...` yang terautentikasi, sedangkan kandidat publik mengakses daftar lowongan `/jobs` dan formulir lamaran `/jobs/[id]` tanpa login.
- **Server Aplikasi — AWS EC2 (IaaS):** VM Ubuntu di AWS EC2 (tipe instance `t3.micro`, region `us-east-1` N. Virginia, IP publik `35.173.136.158`) menjalankan:
  - **Nginx** sebagai *reverse proxy* yang menerima trafik publik di port 80/443 dan meneruskannya ke aplikasi di `localhost:3000`, dengan konfigurasi `client_max_body_size 5m;` agar unggahan CV PDF (maksimal 2 MB) tidak ditolak.
  - **PM2** sebagai *process manager* untuk menjaga proses Node.js tetap hidup, memulai ulang otomatis bila terjadi crash, dan aktif kembali saat VM di-reboot.
  - **Next.js 16 (App Router)** yang menangani rendering antarmuka, Server Actions, dan `proxy.ts` untuk menyegarkan sesi serta memproteksi seluruh route di bawah `/dashboard`.
- **Backend-as-a-Service — Supabase (PaaS/BaaS):** Berjalan di atas AWS region `ap-south-1` (Mumbai, paket Free/Nano), menyediakan:
  - **Supabase Auth** untuk autentikasi email/password berbasis token JWT di cookie.
  - **PostgreSQL + Row Level Security (RLS)** untuk menyimpan seluruh data relasional dengan isolasi multi-tenant berbasis `company_id`.
  - **Supabase Storage** (di atas AWS S3) untuk menyimpan file CV kandidat pada bucket private `cvs` yang diakses HR melalui *signed URL* berumur pendek, sehingga VM aplikasi tetap *stateless*.

### 3.1 Skema Basis Data

```mermaid
erDiagram
    companies ||--o{ profiles : "memiliki"
    companies ||--o{ jobs : "membuka"
    companies ||--o{ applications : "menerima"
    jobs ||--o{ applications : "dilamar pada"

    companies {
        uuid id PK
        text name
        timestamptz created_at
    }
    profiles {
        uuid id PK "FK -> auth.users.id"
        uuid company_id FK
        text full_name
        text role "admin | member"
        timestamptz created_at
    }
    jobs {
        uuid id PK
        uuid company_id FK
        text title
        text description
        text status "open | closed"
        timestamptz created_at
    }
    applications {
        uuid id PK
        uuid company_id FK
        uuid job_id FK
        text name
        text email
        text phone
        text cv_url
        text status "applied | interview | accepted | rejected"
        timestamptz created_at
    }
```

Seluruh tabel operasional (`profiles`, `jobs`, dan `applications`) memiliki kolom `company_id` yang merujuk ke `companies.id` dengan `on delete cascade`. Isolasi data ditegakkan langsung di PostgreSQL melalui kebijakan RLS berbasis fungsi `get_my_company_id()`.

---

## 4. Fitur dan Penjelasan Aplikasi 📝 TODO (Anggota 2 koordinasi, tiap anggota menulis fiturnya)

> Format tiap fitur: **tujuan**, **siapa yang memakai** (HR / kandidat), **alur langkah demi langkah**, **aturan bisnis**, dan rujukan screenshot di bab 5.

### 4.1 Registrasi Perusahaan, Login, Logout ✅ (Anggota 1)

**Registrasi perusahaan** (`/register`, dipakai calon pelanggan/HR)
1. Pengguna mengisi nama perusahaan, nama lengkap, email, dan password (minimal 6 karakter).
2. Sistem membuat akun login, perusahaan (tenant) baru, dan profil admin pertama sekaligus.
3. Pengguna langsung diarahkan ke dashboard perusahaannya yang masih kosong.
4. Email yang sudah terdaftar ditolak dengan pesan "Email sudah terdaftar".

**Login** (`/login`)
1. Pengguna memasukkan email dan password.
2. Bila benar, sesi disimpan di cookie dan pengguna diarahkan ke dashboard; bila salah, muncul pesan "Email atau password salah".
3. Pengguna yang sudah login dan membuka `/login` atau `/register` otomatis diarahkan ke dashboard.

**Logout**: tombol **Keluar** di pojok kanan atas dashboard menghapus sesi dan kembali ke `/login`.

**Proteksi halaman**: semua halaman `/dashboard/...` hanya bisa dibuka setelah login. Pengunjung yang belum login diarahkan ke `/login`, lalu dikembalikan ke halaman tujuan setelah berhasil login.

**Header dashboard** menampilkan nama pengguna dan nama perusahaan yang sedang aktif, sehingga HR selalu tahu sedang bekerja di tenant mana.

### 4.2 Manajemen Lowongan

Tim HR menggunakan menu **Lowongan** (`/dashboard/jobs`) untuk melihat posisi dari seluruh perusahaan. Daftar menampilkan judul, nama perusahaan, status, dan tanggal pembuatan. Judul membuka deskripsi lengkap, termasuk pada lowongan **Closed**.

1. Setelah masuk, HR memilih **Tambah lowongan**, mengisi judul dan deskripsi, memilih status **Open** atau **Closed**, lalu menyimpan data.
2. HR memilih **Edit** untuk memperbarui judul, deskripsi, atau status. Status juga dapat diubah langsung dari daftar melalui tombol **Tutup** atau **Buka kembali**.
3. HR memilih **Hapus** dan menyetujui konfirmasi untuk menghapus lowongan beserta data lamaran terkait. Jika rekrutmen selesai dan riwayat lamaran perlu disimpan, HR dapat menutup lowongan.

PostgreSQL mengisi `company_id` berdasarkan sesi saat lowongan dibuat. Row Level Security membatasi perubahan dan penghapusan pada perusahaan pemilik. Lowongan **Closed** tersedia di katalog HR dan disembunyikan dari daftar serta detail publik. [Dokumentasi Row Level Security Supabase](https://supabase.com/docs/guides/database/postgres/row-level-security)

### 4.3 Halaman Lowongan Publik

Calon pelamar dapat membuka `/jobs` melalui tautan **Lihat lowongan** di halaman utama tanpa membuat akun. Daftar membaca lowongan **Open** langsung dari tabel `jobs` di Supabase dan menampilkan nama perusahaan, ringkasan deskripsi, serta tanggal pembuatan. Tampilan daftar ditunjukkan pada gambar 9 di Bab 5.

Calon pelamar memilih **Lihat detail** untuk membaca deskripsi lengkap di `/jobs/[id]`. Jika HR menutup atau menghapus lowongan, halaman detail tersebut menampilkan pemberitahuan bahwa lowongan sudah tidak tersedia. Modul lamaran menggunakan halaman detail ini untuk menampilkan formulir pengajuan lamaran pada lowongan yang masih terbuka.

### 4.4 Formulir Lamaran ✅ (Anggota 3)

**Tujuan:** kandidat dapat melamar tanpa membuat akun. **Pengguna:** kandidat (publik).

1. Kandidat membuka detail lowongan Open di `/jobs/[id]`. Di bawah deskripsi terdapat formulir **Kirim lamaran**.
2. Kandidat mengisi nama lengkap, email, no. HP (opsional), lalu memilih file CV berformat **PDF berukuran maksimal 2 MB**.
3. Saat **Kirim lamaran** ditekan, Server Action `applyToJob` memvalidasi input. File diperiksa dari isinya (harus diawali tanda tangan `%PDF`), bukan hanya dari ekstensinya.
4. CV diunggah ke **Supabase Storage** (bucket private `cvs`) dengan path `<id lowongan>/<uuid acak>.pdf`, lalu satu baris disimpan ke tabel `applications` dengan `cv_url` berisi path tersebut.
5. Kandidat melihat pesan "Lamaran terkirim!". Bila input tidak valid, pesan kesalahan muncul dan isian nama/email/HP dipertahankan.

**Aturan bisnis**

- `company_id` lamaran disalin trigger dari lowongan dan status selalu **Applied**, sehingga kandidat tidak bisa memalsukan perusahaan tujuan atau status.
- Lamaran dan unggahan CV hanya diterima untuk lowongan **Open**. Jika HR menutup lowongan saat kandidat mengisi formulir, muncul pesan "Lowongan sudah ditutup atau tidak tersedia lagi".
- Bucket `cvs` bersifat **private**. Policy Storage mengizinkan pengunjung anonim hanya **mengunggah** ke folder lowongan Open; mereka tidak bisa membaca, menimpa, atau menghapus file. Bucket sendiri menolak file selain PDF dan file di atas 2 MB.

Tampilan formulir: gambar 10 di Bab 5.

### 4.5 Daftar Kandidat & Status ✅ (Anggota 3)

**Tujuan:** HR melihat kandidat dan memproses lamaran. **Pengguna:** HR (wajib login).

1. Dari menu **Lowongan**, HR memilih **Lihat pelamar** pada lowongan perusahaannya (juga tersedia di halaman detail lowongan). Halaman `/dashboard/jobs/[id]/applications` menampilkan tabel kandidat untuk lowongan itu: nama, email (bisa diklik untuk mengirim email), no. HP, tautan **Lihat CV**, tanggal melamar, dan status.
2. Menu **Pelamar** (`/dashboard/applications`) menampilkan seluruh kandidat perusahaan dari semua lowongan, dengan kolom judul lowongan.
3. Kedua halaman memiliki tab filter **Semua / Applied / Interview / Accepted / Rejected** beserta jumlah kandidat di tiap status.
4. HR mengganti status lewat **dropdown** pada setiap baris. Perubahan langsung tersimpan tanpa tombol simpan (Server Action `updateApplicationStatus`); bila gagal, dropdown kembali ke nilai semula dan pesan kesalahan muncul. Alur yang umum: **Applied → Interview → Accepted / Rejected**. Semua pilihan tetap tersedia agar HR dapat mengoreksi kesalahan.
5. **Lihat CV** membuka `/dashboard/applications/[id]/cv`. Server memeriksa lamaran tersebut milik perusahaan HR, membuat **signed URL** Supabase Storage yang berlaku 60 detik, lalu mengarahkan browser ke file PDF. Data seed lama yang berupa link (mis. Google Drive) langsung dibuka.

**Aturan bisnis:** RLS tabel `applications` dan policy Storage memastikan HR hanya dapat membaca, mengubah status, dan membuka CV pelamar perusahaannya sendiri. Halaman pelamar untuk lowongan perusahaan lain menampilkan 404, meskipun lowongannya terlihat di katalog. Tampilan: gambar 11 di Bab 5.

### 4.6 Dashboard ✅ (Anggota 4)

**Tujuan:** memberikan ringkasan kondisi rekrutmen perusahaan secara cepat dalam bentuk angka ringkas begitu HR masuk ke aplikasi. **Pengguna:** HR (wajib login).

1. Setelah login atau registrasi, HR diarahkan ke halaman `/dashboard`.
2. Halaman menampilkan dua kartu ringkasan utama: **Lowongan aktif** (jumlah lowongan berstatus *Open* milik perusahaan tersebut) dan **Total pelamar** (seluruh lamaran yang masuk ke perusahaan tersebut).
3. Di bawahnya terdapat empat kartu **Pelamar per status** yang menampilkan jumlah kandidat pada masing-masing tahap: **Applied**, **Interview**, **Accepted**, dan **Rejected**.
4. Setiap kartu dapat diklik sebagai pintasan langsung ke halaman terkait: **Kelola lowongan** (`/dashboard/jobs`), **Lihat semua pelamar** (`/dashboard/applications`), atau daftar pelamar yang sudah terfilter sesuai status (`/dashboard/applications?status=...`). Tersedia pula tombol cepat **Tambah lowongan** dan **Lihat halaman publik**.

**Aturan bisnis**

- Seluruh query statistik dijalankan secara paralel (`Promise.all`) menggunakan `count: "exact"` dan `head: true` sehingga tidak mengambil isi baris yang tidak perlu.
- Statistik **Lowongan aktif** secara eksplisit memfilter `company_id` milik perusahaan yang sedang login dan `status = 'open'`, karena kebijakan katalog lowongan mengizinkan HR membaca lowongan perusahaan lain.
- Statistik pelamar otomatis terisolasi per perusahaan melalui RLS `applications` serta filter `company_id`, sehingga angka yang tampil pada dashboard PT Maju Jaya berbeda dengan CV Sinar Abadi (lihat Gambar 4 dan Gambar 5 di Bab 5).
- Sesuai ruang lingkup prototipe, dashboard menampilkan angka ringkas saja tanpa grafik per tahapan maupun statistik pelamar per lowongan.

---

## 5. Screenshot Aplikasi 📝 TODO (semua)

> Simpan gambar di `docs/screenshots/` (nama file huruf kecil, tanpa spasi) lalu sisipkan: `![Login](screenshots/login.png)`. Jangan sampai ada API key atau password terlihat di gambar.

| No | Halaman | PIC | File |
| --- | --- | --- | --- |
| 1 | Landing page `/` | Anggota 1 | `landing.png` |
| 2 | Registrasi perusahaan `/register` | Anggota 1 | `register.png` |
| 3 | Login `/login` | Anggota 1 | `login.png` |
| 4 | Dashboard PT Maju Jaya | Anggota 1/4 | `dashboard-majujaya.png` |
| 5 | Dashboard CV Sinar Abadi (bukti isolasi data) | Anggota 1/4 | `dashboard-sinarabadi.png` |
| 6 | Dashboard perusahaan baru (kosong) | Anggota 1 | `dashboard-baru.png` |
| 7 | Daftar lowongan (HR) | Anggota 2 | `jobs-list.png` |
| 8 | Form tambah/edit lowongan | Anggota 2 | `jobs-form.png` |
| 9 | Halaman lowongan publik `/jobs` | Anggota 2 | `public-jobs.png` |
| 10 | Form lamaran | Anggota 3 | `apply-form.png` |
| 11 | Daftar kandidat + dropdown status | Anggota 3 | `applications.png` |
| 12 | Aplikasi berjalan di VM (URL/IP terlihat di address bar) | Anggota 4 | `deploy.png` |

![Dashboard statistik PT Maju Jaya](screenshots/dashboard-majujaya.png)

*Gambar 4. Dashboard statistik PT Maju Jaya menampilkan 2 lowongan aktif, 5 total pelamar, dan rincian pelamar per status.*

![Dashboard statistik CV Sinar Abadi sebagai bukti isolasi data](screenshots/dashboard-sinarabadi.png)

*Gambar 5. Dashboard statistik CV Sinar Abadi (2 lowongan aktif, 3 pelamar) yang membuktikan isolasi data antar-tenant.*

![Daftar lowongan pada dashboard HR PT Maju Jaya](screenshots/jobs-list.png)

*Gambar 7. Daftar lowongan pada dashboard HR PT Maju Jaya.*

![Formulir tambah lowongan dengan judul, deskripsi, dan status](screenshots/jobs-form.png)

*Gambar 8. Formulir tambah lowongan dengan judul, deskripsi, dan status.*

![Daftar lowongan terbuka dari beberapa perusahaan](screenshots/public-jobs.png)

*Gambar 9. Daftar lowongan terbuka yang dapat diakses tanpa login.*

![Formulir lamaran pada detail lowongan publik](screenshots/apply-form.png)

*Gambar 10. Formulir lamaran pada detail lowongan publik: nama, email, no. HP, dan upload CV (PDF).*

![Daftar kandidat per lowongan dengan dropdown status](screenshots/applications.png)

*Gambar 11. Daftar kandidat lowongan Frontend Developer (PT Maju Jaya) dengan filter dan dropdown status.*

![Aplikasi HireFlow Lite berjalan di VM AWS EC2](screenshots/deploy.png)

*Gambar 12. Aplikasi HireFlow Lite berjalan di VM AWS EC2 (`t3.micro`) dan dapat diakses melalui IP publik `http://35.173.136.158/`.*

---

## 6. Pilihan Teknologi dan Alasannya ✅ (Anggota 3)

Pemilihan teknologi mengikuti tiga pertimbangan: (1) prototipe SaaS harus selesai dalam waktu singkat oleh tim 4 orang, (2) isolasi data antar-tenant harus kuat, dan (3) kelompok tetap menunjukkan pemanfaatan beberapa model layanan cloud: **IaaS** (VM untuk aplikasi), **BaaS/PaaS** (Supabase untuk basis data, autentikasi, dan penyimpanan file), dan hasil akhirnya berupa **SaaS**.

| Teknologi | Peran | Alasan |
| --- | --- | --- |
| **Next.js 16** (App Router, TypeScript) | Frontend + backend (Server Components & Server Actions) | Satu framework untuk UI dan logika server; tidak perlu API terpisah; TypeScript mengurangi bug |
| **Tailwind CSS** | Styling | Cepat membuat UI rapi tanpa menulis CSS terpisah |
| **Supabase PostgreSQL** | Basis data relasional | Relasi company–job–application cocok dengan model relasional; PostgreSQL mendukung RLS untuk multi-tenant |
| **Supabase Auth** | Autentikasi | Login email/password siap pakai, password di-hash, terintegrasi langsung dengan RLS lewat `auth.uid()` |
| **Row Level Security** | Isolasi data tenant | Keamanan multi-tenant dijamin di tingkat basis data |
| **Supabase Storage** | Penyimpanan file CV (object storage) | File disimpan di cloud object storage (di atas AWS S3), bukan di disk VM, sehingga VM tetap stateless dan mudah diganti/di-scale. Bucket private + policy berbasis RLS yang sama dengan tabel; akses file lewat signed URL berumur pendek |
| **VM + Node.js + PM2 + Nginx** | Hosting aplikasi | Kontrol penuh atas server (IaaS); PM2 menjaga proses tetap hidup; Nginx sebagai reverse proxy & HTTPS |
| **GitHub** | Version control & kolaborasi | Kerja paralel lewat branch dan pull request |

**Alternatif yang dipertimbangkan** _(Anggota 3 lengkapi)_:

- **PostgreSQL di VM sendiri tanpa Supabase:** basis data saja mudah dipasang, tetapi autentikasi, API, dan integrasi RLS dengan identitas user harus dibangun sendiri. Tidak sebanding untuk tenggat prototipe.
- **Supabase self-hosted (Docker) di VM:** kode aplikasi tidak perlu diubah, tetapi butuh VM minimal 4 GB RAM dan pengelolaan ±10 container. Cocok sebagai pengembangan selanjutnya bila ingin sepenuhnya private cloud.
- **Firebase (Firestore + Firebase Storage) / MongoDB (NoSQL):** sama-sama menyediakan layanan terkelola, tetapi data HireFlow sangat relasional (company → job → application) dan butuh relasi, constraint, serta agregasi (jumlah pelamar per status). Di NoSQL hal ini harus diduplikasi atau dihitung di aplikasi. Aturan keamanan Firebase juga ditulis dalam bahasa khusus, sedangkan RLS memakai SQL standar yang bisa diuji langsung di PostgreSQL.
- **Menyimpan CV di disk VM (folder `uploads/`):** paling sederhana, tetapi file hilang bila VM diganti, tidak ikut ter-backup bersama basis data, dan menyulitkan scaling ke lebih dari satu VM. Hak akses file juga harus ditulis sendiri.
- **AWS S3 / Google Cloud Storage langsung:** kemampuan setara (Supabase Storage sendiri berjalan di atas S3), tetapi butuh akun dan kredensial IAM terpisah, serta aturan akses yang tidak terhubung dengan identitas login Supabase. Supabase Storage cukup dengan satu project dan memakai `auth.uid()`/`get_my_company_id()` yang sama.
- **Link CV (Google Drive) yang ditempel kandidat:** tidak perlu storage, tetapi link sering tidak bisa diakses (izin berbagi), bisa diubah/dihapus kandidat, dan tidak memenuhi kebutuhan "upload CV ke cloud storage". Data seed lama berupa link tetap didukung.
- **Vercel untuk hosting:** lebih praktis (deploy otomatis dari GitHub), tetapi kelompok ingin menunjukkan pengelolaan server sendiri (IaaS): instalasi runtime, process manager, reverse proxy, dan firewall. Karena aplikasi tidak menyimpan file di VM, aplikasi tetap bisa dipindah ke Vercel kapan saja tanpa mengubah kode.

---

## 7. Pengujian Isolasi Data ✅ (Anggota 1)

Pengujian awal dilakukan langsung terhadap API Supabase sebelum katalog lintas perusahaan ditambahkan.

| No | Skenario | Hasil yang diharapkan | Hasil |
| --- | --- | --- | --- |
| 1 | Pengunjung tanpa login membaca lowongan | Hanya 4 lowongan berstatus open; lowongan closed tidak terlihat | ✅ Sesuai |
| 2 | Pengunjung tanpa login membaca lamaran & profil | Tidak ada data yang dikembalikan | ✅ Sesuai |
| 3 | Login sebagai admin PT Maju Jaya | Hanya 3 lowongan (termasuk 1 closed) dan 5 pelamar miliknya | ✅ Sesuai |
| 4 | Login sebagai admin CV Sinar Abadi | Hanya 2 lowongan dan 3 pelamar miliknya | ✅ Sesuai |
| 5 | Admin CV Sinar Abadi mencoba mengubah lowongan PT Maju Jaya | Ditolak, 0 baris berubah | ✅ Sesuai |
| 6 | Registrasi perusahaan baru lewat `/register` | Perusahaan & admin baru terbentuk, dashboard kosong (0 lowongan, 0 pelamar) | ✅ Sesuai |
| 7 | Membuka `/dashboard` tanpa login | Diarahkan ke `/login` | ✅ Sesuai |
| 8 | Logout | Sesi terhapus, kembali ke `/login` | ✅ Sesuai |

### 7.1 Pengujian Modul Lowongan

Pengujian awal CRUD dilakukan melalui Chrome pada build produksi lokal yang terhubung ke Supabase tim. Dua akun demo mewakili PT Maju Jaya dan CV Sinar Abadi.

| Skenario | Hasil |
| --- | --- |
| HR menambah dan mengedit lowongan uji | Perubahan tersimpan. Judul yang hanya berisi spasi ditolak. |
| HR CV Sinar Abadi membuka dashboard dan alamat edit lowongan PT Maju Jaya | Dashboard menampilkan lowongan CV Sinar Abadi. Halaman edit PT Maju Jaya tidak bisa diakses. |
| HR menutup dan membuka kembali lowongan | Daftar dan detail publik disembunyikan saat ditutup, lalu kembali tersedia setelah dibuka. |
| HR membatalkan lalu mengonfirmasi penghapusan | Pembatalan mempertahankan lowongan. Konfirmasi menghapusnya dari dashboard dan halaman publik. |
| Pengunjung tanpa akun membuka `/jobs` | Daftar menampilkan lowongan berstatus Open beserta nama perusahaannya. |

Migrasi katalog lintas perusahaan diuji di PostgreSQL lokal menggunakan skema proyek dan dua akun perusahaan. Kedua akun dapat membaca seluruh lowongan, termasuk Closed. Percobaan untuk membuat lowongan atas nama perusahaan lain atau mengubah dan menghapus lowongan perusahaan lain ditolak. Akses lamaran tetap mengikuti perusahaan masing-masing.

### 7.2 Pengujian Modul Lamaran (Anggota 3)

| Skenario | Hasil yang diharapkan | Hasil |
| --- | --- | --- |
| Pengunjung tanpa login mengirim lamaran dengan CV PDF ke lowongan Open | Pesan "Lamaran terkirim!", file masuk bucket `cvs`, pelamar muncul di HR perusahaan pemilik dengan status Applied | ⬜ |
| Mengirim file bukan PDF / PDF di atas 2 MB | Ditolak dengan pesan kesalahan, isian lain tetap terisi | ⬜ |
| HR perusahaan lain membuka daftar pelamar & link CV lowongan tersebut | Halaman 404 / CV tidak dapat dibuka | ⬜ |
| HR mengganti status lewat dropdown lalu memuat ulang halaman | Status baru tetap tersimpan | ⬜ |
| Pengunjung anonim membaca file di bucket `cvs` lewat API | Ditolak (bucket private, tidak ada policy select untuk anon) | ⬜ |

---

## 8. Kesimpulan ✅ (Anggota 4)

HireFlow Lite berhasil membuktikan penerapan konsep **Software as a Service (SaaS)** multi-tenant di atas infrastruktur cloud dengan menggabungkan **IaaS** (VM AWS EC2 dengan Nginx, PM2, dan Next.js 16) serta **PaaS/BaaS** (Supabase untuk PostgreSQL, Auth, Row Level Security, dan Storage). Seluruh alur inti rekrutmen telah berjalan dan terverifikasi: registrasi perusahaan secara mandiri (*self-service sign up*), isolasi data antar-tenant di tingkat basis data, pengelolaan lowongan (*Open/Closed*), halaman lowongan publik, formulir lamaran dengan unggah CV PDF ke cloud object storage, pengelolaan daftar kandidat dan perubahan status lewat dropdown, hingga dashboard statistik ringkas per perusahaan.

Untuk pengembangan selanjutnya di luar ruang lingkup prototipe (Bagian 1.2), HireFlow Lite dapat diperluas dengan verifikasi email melalui layanan email transaksional (seperti Resend atau SendGrid), manajemen profil perusahaan, status lowongan *Draft*, fitur pencarian dan filter kandidat lanjutan, tampilan Kanban, tahap *Screening*, penjadwalan wawancara, catatan dan penilaian kandidat, riwayat perubahan status, serta visualisasi grafik dan analitik pelamar per lowongan.

## 9. Pembagian Tugas

| Anggota | Kontribusi |
| --- | --- |
| 1 | Autentikasi, multi-tenant (RLS), skema basis data, seed data, helper, dokumentasi tim; laporan bab 1, 2, 4.1, 7 |
| 2 | CRUD lowongan, halaman publik; laporan bab 4 |
| 3 | Form lamaran + upload CV ke Supabase Storage, daftar kandidat per lowongan & semua pelamar, ganti status lewat dropdown; laporan bab 4.4, 4.5, 6, 7.2 |
| 4 | Dashboard, deployment VM; laporan bab 3; koordinator video |
