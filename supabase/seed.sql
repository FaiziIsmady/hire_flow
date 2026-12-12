-- =====================================================================
-- HireFlow Lite - seed.sql (DATA DEMO)
-- Jalankan SETELAH migrations/0001_init.sql, lewat SQL Editor.
-- Aman dijalankan ulang: data demo lama dihapus dulu lalu dibuat ulang.
--
-- Akun demo (password sama: password123):
--   admin@majujaya.test     -> PT Maju Jaya
--   admin@sinarabadi.test   -> CV Sinar Abadi
--
-- Login bergantian dengan dua akun ini untuk menunjukkan bahwa data
-- setiap perusahaan terisolasi (RLS).
-- =====================================================================

do $$
declare
  v_user_a    uuid := '11111111-1111-1111-1111-111111111111';
  v_user_b    uuid := '22222222-2222-2222-2222-222222222222';
  v_company_a uuid;
  v_company_b uuid;
  v_job       uuid;
begin
  -- 1. Bersihkan data demo lama ----------------------------------------
  delete from public.companies
  where id in (select company_id from public.profiles where id in (v_user_a, v_user_b));
  delete from auth.users where id in (v_user_a, v_user_b);

  -- 2. Buat akun login demo -------------------------------------------
  -- Trigger on_auth_user_created otomatis membuat company + profile admin
  -- dari raw_user_meta_data (sama seperti registrasi lewat halaman /register).
  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change
  ) values
  (
    '00000000-0000-0000-0000-000000000000', v_user_a, 'authenticated', 'authenticated',
    'admin@majujaya.test', extensions.crypt('password123', extensions.gen_salt('bf')), now(),
    '{"provider":"email","providers":["email"]}',
    '{"company_name":"PT Maju Jaya","full_name":"Andi Pratama"}',
    now(), now(), '', '', '', ''
  ),
  (
    '00000000-0000-0000-0000-000000000000', v_user_b, 'authenticated', 'authenticated',
    'admin@sinarabadi.test', extensions.crypt('password123', extensions.gen_salt('bf')), now(),
    '{"provider":"email","providers":["email"]}',
    '{"company_name":"CV Sinar Abadi","full_name":"Siti Rahma"}',
    now(), now(), '', '', '', ''
  );

  insert into auth.identities (
    id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at
  ) values
  (
    gen_random_uuid(), v_user_a, v_user_a::text,
    jsonb_build_object('sub', v_user_a::text, 'email', 'admin@majujaya.test', 'email_verified', true),
    'email', now(), now(), now()
  ),
  (
    gen_random_uuid(), v_user_b, v_user_b::text,
    jsonb_build_object('sub', v_user_b::text, 'email', 'admin@sinarabadi.test', 'email_verified', true),
    'email', now(), now(), now()
  );

  select company_id into v_company_a from public.profiles where id = v_user_a;
  select company_id into v_company_b from public.profiles where id = v_user_b;

  -- 3. PT Maju Jaya: lowongan + pelamar --------------------------------
  insert into public.jobs (company_id, title, description, status)
  values (v_company_a, 'Frontend Developer',
          'Membangun antarmuka web dengan React/Next.js.', 'open')
  returning id into v_job;
  insert into public.applications (job_id, name, email, phone, cv_url, status) values
    (v_job, 'Budi Santoso',  'budi@example.com',  '081200000001', 'https://drive.google.com/demo-budi',  'applied'),
    (v_job, 'Citra Lestari', 'citra@example.com', '081200000002', 'https://drive.google.com/demo-citra', 'interview'),
    (v_job, 'Dewi Anggraini','dewi@example.com',  '081200000003', 'https://drive.google.com/demo-dewi',  'accepted');

  insert into public.jobs (company_id, title, description, status)
  values (v_company_a, 'Backend Developer',
          'Mengembangkan API dan basis data PostgreSQL.', 'open')
  returning id into v_job;
  insert into public.applications (job_id, name, email, phone, cv_url, status) values
    (v_job, 'Eko Wijaya',    'eko@example.com',   '081200000004', 'https://drive.google.com/demo-eko',   'applied'),
    (v_job, 'Fajar Nugroho', 'fajar@example.com', '081200000005', 'https://drive.google.com/demo-fajar', 'rejected');

  insert into public.jobs (company_id, title, description, status)
  values (v_company_a, 'UI/UX Designer',
          'Merancang alur dan tampilan aplikasi. (Lowongan sudah ditutup)', 'closed');

  -- 4. CV Sinar Abadi: lowongan + pelamar ------------------------------
  insert into public.jobs (company_id, title, description, status)
  values (v_company_b, 'Staf Administrasi',
          'Mengelola dokumen dan administrasi kantor.', 'open')
  returning id into v_job;
  insert into public.applications (job_id, name, email, phone, cv_url, status) values
    (v_job, 'Gita Permata',  'gita@example.com',  '081300000001', 'https://drive.google.com/demo-gita',  'applied'),
    (v_job, 'Hendra Saputra','hendra@example.com','081300000002', 'https://drive.google.com/demo-hendra','interview');

  insert into public.jobs (company_id, title, description, status)
  values (v_company_b, 'Digital Marketing',
          'Mengelola media sosial dan kampanye iklan online.', 'open')
  returning id into v_job;
  insert into public.applications (job_id, name, email, phone, cv_url, status) values
    (v_job, 'Indah Puspita', 'indah@example.com', '081300000003', 'https://drive.google.com/demo-indah', 'applied');
end;
$$;
