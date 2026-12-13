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

### 4.6 Dashboard 📝 (Anggota 4)
_Isi: jumlah lowongan aktif, jumlah pelamar, jumlah per status; angka hanya untuk perusahaan yang login._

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

## 8. Kesimpulan 📝 TODO (Anggota 4 atau siapa pun yang selesai duluan)

_Isi 1–2 paragraf: HireFlow Lite berhasil menerapkan model SaaS multi-tenant di cloud; fitur yang sudah jalan; rencana pengembangan selanjutnya (lihat 1.2)._

## 9. Pembagian Tugas

| Anggota | Kontribusi |
| --- | --- |
| 1 | Autentikasi, multi-tenant (RLS), skema basis data, seed data, helper, dokumentasi tim; laporan bab 1, 2, 4.1, 7 |
| 2 | CRUD lowongan, halaman publik; laporan bab 4 |
| 3 | Form lamaran + upload CV ke Supabase Storage, daftar kandidat per lowongan & semua pelamar, ganti status lewat dropdown; laporan bab 4.4, 4.5, 6, 7.2 |
| 4 | Dashboard, deployment VM; laporan bab 3; koordinator video |
