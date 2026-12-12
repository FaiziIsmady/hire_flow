# Cara Kerja Auth & Multi-tenant (bahan presentasi Anggota 1)

## Inti dalam 3 kalimat

1. **Auth** (siapa kamu?) ditangani **Supabase Auth**: email + password, lalu browser menyimpan "kartu identitas" (token) di cookie.
2. Setiap user terhubung ke **satu perusahaan** lewat tabel `profiles` (kolom `company_id`).
3. **Row Level Security (RLS)** di PostgreSQL menjaga isolasi profil, kandidat, dan pengelolaan lowongan. Katalog lowongan dapat dibaca lintas perusahaan oleh HR.

## Analogi

Bayangkan satu gedung apartemen (= satu database) dihuni banyak keluarga (= perusahaan/tenant).

- **Login** = menunjukkan KTP ke satpam, lalu diberi kartu akses.
- **company_id** = nomor unit apartemen yang tertulis di kartu akses.
- **RLS** = setiap pintu unit punya kunci elektronik yang hanya terbuka untuk kartu dengan nomor unit yang sama. Walaupun ada yang salah tulis kode aplikasi, pintunya tetap tidak terbuka.

Inilah model **multi-tenant**: satu aplikasi & satu database dipakai bersama banyak pelanggan, tetapi datanya terisolasi. Ini ciri khas SaaS.

## Alur registrasi

```
Form /register (nama perusahaan, nama, email, password)
  │
  ▼
Server Action register() → supabase.auth.signUp({ email, password,
                                 data: { company_name, full_name } })
  │
  ▼
Supabase Auth membuat baris di auth.users
  │  (trigger database on_auth_user_created)
  ▼
Fungsi handle_new_user():
  1. INSERT companies (name)            → dapat company_id baru
  2. INSERT profiles (id=user, company_id, full_name, role='admin')
  │  (semua dalam 1 transaksi: gagal satu, batal semua)
  ▼
User langsung login → diarahkan ke /dashboard
```

Kenapa pakai trigger di database? Supaya tidak mungkin ada user tanpa perusahaan, dan pembuatan company + profile terjadi atomik (sekaligus).

## Alur login & proteksi halaman

```
Form /login → signInWithPassword() → token disimpan di cookie
Setiap request → proxy.ts:
   - menyegarkan token kalau hampir kedaluwarsa
   - buka /dashboard/* tanpa login?  → redirect ke /login
   - buka /login padahal sudah login? → redirect ke /dashboard
Logout → signOut() → cookie dihapus → redirect ke /login
```

## Cara RLS bekerja

Fungsi kunci:

```sql
get_my_company_id()  =  select company_id from profiles where id = auth.uid()
```

`auth.uid()` adalah ID user yang diambil dari token login. Contoh kebijakan perubahan lowongan:

```sql
create policy "Member mengubah lowongan company sendiri"
  on jobs for update to authenticated
  using (company_id = get_my_company_id())
  with check (company_id = get_my_company_id());
```

PostgreSQL memeriksa perusahaan pemilik sebelum perubahan dan memeriksa kembali kepemilikan setelah perubahan. Untuk statistik perusahaan, aplikasi menambahkan filter `company_id` karena akun HR juga memiliki akses baca ke katalog lintas perusahaan.

### Ringkasan aturan akses

| Tabel | User login (HR) | Pengunjung publik (tanpa login) |
| --- | --- | --- |
| companies | baca company sendiri dan company yang memiliki lowongan, ubah company sendiri | baca nama company yang punya lowongan open |
| profiles | baca rekan satu company, ubah profil sendiri | ✖ |
| jobs | lihat semua lowongan, kelola lowongan company sendiri | baca lowongan **open** saja |
| applications | baca, ubah status, hapus lamaran company sendiri | **hanya boleh insert** (melamar) ke lowongan open; tidak bisa membaca |

### Pengaman tambahan

- `jobs.company_id` otomatis terisi company user, jadi HR tidak bisa membuat lowongan atas nama company lain.
- `applications.company_id` disalin dari lowongan oleh trigger, jadi pelamar tidak bisa memalsukan company tujuan. Lamaran dari publik selalu berstatus `applied`.
- Fungsi `get_my_company_id()` memakai `security definer` agar policy tidak memanggil dirinya sendiri berulang-ulang (infinite recursion).

## Demo isolasi data (untuk video)

1. Login sebagai `admin@majujaya.test` (password `password123`): dashboard menampilkan 3 lowongan, 5 pelamar.
2. Logout, login sebagai `admin@sinarabadi.test`: statistik menampilkan 2 lowongan dan 3 pelamar miliknya. Menu **Lowongan** menampilkan katalog lintas perusahaan dan tombol pengelolaan pada lowongan CV Sinar Abadi.
3. Daftarkan perusahaan baru lewat `/register`: dashboard kosong (0 lowongan, 0 pelamar).
4. (Opsional) Buka `/dashboard` di jendela incognito: otomatis diarahkan ke `/login`.

## Pertanyaan yang mungkin muncul

- **Kenapa tidak pakai satu database per perusahaan?** Lebih mahal dan sulit dikelola. Model shared database + `company_id` + RLS paling umum untuk SaaS skala kecil–menengah.
- **Kalau ada bug di kode aplikasi yang lupa filter company?** Tetap aman karena RLS di database yang menyaring.
- **Anon key terlihat di browser, apakah bahaya?** Tidak. Anon key memang publik; yang membatasi akses adalah RLS. Kunci rahasia (`service_role`) tidak pernah dipakai di aplikasi.
- **Password disimpan di mana?** Di Supabase Auth, dalam bentuk hash (bcrypt), bukan teks asli.
