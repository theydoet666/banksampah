-- ============================================================
-- SEED DATA — dijalankan otomatis setelah migrasi oleh
-- `supabase db reset` (atau `supabase db push` + seed).
-- Berisi: master data (unit, kategori, jenis, harga, pengepul)
--         dan akun demo (email + password: admin123).
-- ============================================================

-- Bersihkan data lama agar tidak duplikat jika dijalankan ulang
TRUNCATE TABLE harga_jual, harga_beli, jenis_sampah, kategori_sampah, pengepul, units CASCADE;

-- Data Units
INSERT INTO units (id, nama_unit, banjar, penanggung_jawab) VALUES
('372e5b4e-e856-4631-9e91-e66ac9d8d947', 'Unit Pasdalem', 'Pasdalem', 'I Kadek Karya Yasa, SH'),
('43508263-2f67-4cd1-b192-295771c76972', 'Unit Selat', 'Selat', 'Putu Adi Wirya Nuhgraha, S.Ars'),
('7473e918-c3f8-46e9-b5b0-2ed59b5f175b', 'Unit Kebon Kelod', 'Kebon Kelod', 'I Nyoman Suwiyadnya'),
('81733816-5c4a-4384-885c-6dc9db8905fa', 'Unit Kebon Kaja', 'Kebon Kaja', 'I Wayan Winiastra'),
('2033e050-edab-43dc-b8bc-1353cd5d3d1f', 'Unit Belega Kanginan', 'Belega Kanginan', 'I Nyoman Asmara,SS'),
('2218b221-522e-4bcc-9436-0def2ea881c5', 'Unit Jasri 1', 'Jasri', 'I Gede Putra Budiyasa'),
('8b6f3d9d-93f9-43d6-ad58-93d8a866cb7d', 'Unit Jasri 2', 'Jasri', NULL);

-- Data Kategori Sampah
INSERT INTO kategori_sampah (id, nama_kategori, deskripsi, kelompok_lh) VALUES
('9a482048-15a7-4e73-b360-bffbf9cc3e3e', 'Kertas', 'Sampah berbahan kertas', 'anorganik'),
('5d23d13d-d073-4d10-beb5-4b0a8c1ba779', 'Plastik', 'Sampah berbahan plastik', 'anorganik'),
('83f9b500-18fb-451b-99fa-648b93d8d5dc', 'Logam', 'Sampah berbahan logam & lainnya', 'anorganik');

-- Data Jenis Sampah
INSERT INTO jenis_sampah (id, kategori_id, nama_jenis, satuan) VALUES
('a1bc6dfd-774a-4233-881c-b7aeeb50efb8', '9a482048-15a7-4e73-b360-bffbf9cc3e3e', 'Kardus', 'kg'),
('c2073a6f-aedd-4609-a50a-d7c8631c58cb', '9a482048-15a7-4e73-b360-bffbf9cc3e3e', 'Cetak', 'kg'),
('02886671-873b-4131-9192-f67132a47194', '9a482048-15a7-4e73-b360-bffbf9cc3e3e', 'Buram/CD', 'kg'),
('bfe31260-d0bc-45a1-9d8c-bf0fc879b036', '9a482048-15a7-4e73-b360-bffbf9cc3e3e', 'Buku Campur', 'kg'),
('4158cc3e-0146-48b5-975e-0abf21dc6251', '9a482048-15a7-4e73-b360-bffbf9cc3e3e', 'Duplek', 'kg'),
('73df68f7-adeb-4ec5-945e-9529faad05aa', '9a482048-15a7-4e73-b360-bffbf9cc3e3e', 'Kerat Telor', 'kg'),
('5e572a4a-84a7-4ac8-aebf-1b4a2f9a3680', '9a482048-15a7-4e73-b360-bffbf9cc3e3e', 'Tetrapeck', 'kg'),
('5f01ef3f-63d8-4bd5-93ed-02d6dea8932b', '5d23d13d-d073-4d10-beb5-4b0a8c1ba779', 'Emberan', 'kg'),
('b2168409-38aa-4c7e-8a2e-0e0f8b476423', '5d23d13d-d073-4d10-beb5-4b0a8c1ba779', 'Emberan C', 'kg'),
('22511a39-e5d3-42ea-a2ef-76d824458532', '5d23d13d-d073-4d10-beb5-4b0a8c1ba779', 'Aqua Sok B', 'kg'),
('67ad8c9c-2368-4fa6-9f14-2cb37aa31c35', '5d23d13d-d073-4d10-beb5-4b0a8c1ba779', 'Aqua Sok K', 'kg'),
('58338d4f-266f-4131-bda8-37dca0251c3a', '5d23d13d-d073-4d10-beb5-4b0a8c1ba779', 'Pet Bening', 'kg'),
('ff4ab67f-9b2f-4093-a1dc-4048c85e13eb', '5d23d13d-d073-4d10-beb5-4b0a8c1ba779', 'Pet Biru Muda', 'kg'),
('0158e92c-1624-4593-8b89-3e421b7cb311', '5d23d13d-d073-4d10-beb5-4b0a8c1ba779', 'Pet Warna', 'kg'),
('e0619140-1e22-4361-ab40-21dba0a28da5', '5d23d13d-d073-4d10-beb5-4b0a8c1ba779', 'Pet Kotor', 'kg'),
('e6242f73-cb8c-46a8-887c-6aaaac07ab03', '5d23d13d-d073-4d10-beb5-4b0a8c1ba779', 'Putihan', 'kg'),
('45f5ede8-f22a-4ad8-ba31-3d4ecf8b7ee1', '5d23d13d-d073-4d10-beb5-4b0a8c1ba779', 'Ale-Ale', 'kg'),
('3a021839-5ec9-40a5-b3a3-7ee18493c8c3', '5d23d13d-d073-4d10-beb5-4b0a8c1ba779', 'Kerasan', 'kg'),
('e147919c-8630-46f6-b59b-efe0997d5b26', '5d23d13d-d073-4d10-beb5-4b0a8c1ba779', 'Paralon', 'kg'),
('f8adbd7f-5dd6-4c3b-a771-c7c0f532a6e6', '5d23d13d-d073-4d10-beb5-4b0a8c1ba779', 'Galon', 'kg'),
('9c46058c-5644-4c4f-8886-3e4262840507', '5d23d13d-d073-4d10-beb5-4b0a8c1ba779', 'Tutup Pet', 'kg'),
('d1e0f9c8-3915-41f2-85b5-c7eb72bb04c7', '5d23d13d-d073-4d10-beb5-4b0a8c1ba779', 'Yakult', 'kg'),
('89061419-42d4-48e5-8858-f6c1e9c8c862', '5d23d13d-d073-4d10-beb5-4b0a8c1ba779', 'Plastik Kresek', 'kg'),
('fc69bda6-5ca6-400f-b1c2-9ec33a7a836e', '5d23d13d-d073-4d10-beb5-4b0a8c1ba779', 'Plastik PE/Bening', 'kg'),
('ef4ab86f-0d59-4e07-bc78-e40685503556', '5d23d13d-d073-4d10-beb5-4b0a8c1ba779', 'Spons', 'kg'),
('8b8ce912-ff37-46d1-9bb0-e7c49cf1a7d4', '5d23d13d-d073-4d10-beb5-4b0a8c1ba779', 'Kampil', 'kg'),
('53df40cd-ada0-4ee0-81f7-b80ebbfb0e67', '5d23d13d-d073-4d10-beb5-4b0a8c1ba779', 'Multilayer', 'kg'),
('3c8b8f6b-3bf9-4ee0-9d6b-4526480aa098', '83f9b500-18fb-451b-99fa-648b93d8d5dc', 'Besi 1', 'kg'),
('6228a6be-3131-44f4-b467-e5e134b82457', '83f9b500-18fb-451b-99fa-648b93d8d5dc', 'Besi 2', 'kg'),
('b4f1e029-d5b4-484b-9ac8-61f4e66864cd', '83f9b500-18fb-451b-99fa-648b93d8d5dc', 'Omplong', 'kg'),
('deccd94c-d8ee-452a-9775-95c53d6f0e7e', '83f9b500-18fb-451b-99fa-648b93d8d5dc', 'Paku', 'kg'),
('db3d351a-76fe-4ac9-bfe9-429bb6979f4f', '83f9b500-18fb-451b-99fa-648b93d8d5dc', 'Seng', 'kg'),
('f5908e17-deed-41ad-a33e-92ce01b562cc', '83f9b500-18fb-451b-99fa-648b93d8d5dc', 'Minyak Jelantah', 'kg'),
('8ed50798-e673-4809-81ab-32563d3bed8a', '83f9b500-18fb-451b-99fa-648b93d8d5dc', 'Kelapa', 'kg'),
('2dc20fbf-c5a8-400e-a37b-ba249eee9502', '83f9b500-18fb-451b-99fa-648b93d8d5dc', 'Botol Beer Bintang Besar', 'buah'),
('5b2f6bd2-890b-4db4-99df-2c8fc743749f', '83f9b500-18fb-451b-99fa-648b93d8d5dc', 'Botol Beer Bintang Kecil', 'buah'),
('7e732440-3a0d-406e-b372-1c3a41e0e052', '83f9b500-18fb-451b-99fa-648b93d8d5dc', 'Botol Beer Singaraja Besar', 'buah'),
('2cb69049-dc04-4ae8-a7a0-50ef88ed1ea0', '83f9b500-18fb-451b-99fa-648b93d8d5dc', 'Botol Beer Singaraja Kecil', 'buah'),
('ecd484ae-1042-4165-bd4b-af2b106e5d49', '83f9b500-18fb-451b-99fa-648b93d8d5dc', 'Botol Beer Draft', 'buah'),
('e6dff50f-6fea-4f84-b9c5-30e2485b7e37', '83f9b500-18fb-451b-99fa-648b93d8d5dc', 'Beling', 'kg'),
('0af59dbf-0ec7-4cc1-98cd-8dce42f258f0', '83f9b500-18fb-451b-99fa-648b93d8d5dc', 'TV Besar', 'unit'),
('ce9d0146-408d-4bb3-84ef-ec143c1a0d21', '83f9b500-18fb-451b-99fa-648b93d8d5dc', 'TV Kecil', 'unit'),
('9c152b2f-1c07-4e48-af10-80e2dabd242f', '83f9b500-18fb-451b-99fa-648b93d8d5dc', 'Aluminium 1', 'kg'),
('63eea051-38b6-4d99-9f03-8a996b52f6cd', '83f9b500-18fb-451b-99fa-648b93d8d5dc', 'Aluminium 2', 'buah'),
('54cadd07-4232-493c-932d-93bc655febc8', '83f9b500-18fb-451b-99fa-648b93d8d5dc', 'Aki', 'kg'),
('453a9bec-3c44-4e3b-aaac-226ae723cedc', '83f9b500-18fb-451b-99fa-648b93d8d5dc', 'Dynamo', 'kg');

-- Data Harga Beli
INSERT INTO harga_beli (jenis_sampah_id, harga_satuan) VALUES
('a1bc6dfd-774a-4233-881c-b7aeeb50efb8', 1000),
('c2073a6f-aedd-4609-a50a-d7c8631c58cb', 1400),
('02886671-873b-4131-9192-f67132a47194', 800),
('bfe31260-d0bc-45a1-9d8c-bf0fc879b036', 800),
('4158cc3e-0146-48b5-975e-0abf21dc6251', 200),
('73df68f7-adeb-4ec5-945e-9529faad05aa', 100),
('5e572a4a-84a7-4ac8-aebf-1b4a2f9a3680', 50),
('5f01ef3f-63d8-4bd5-93ed-02d6dea8932b', 1200),
('b2168409-38aa-4c7e-8a2e-0e0f8b476423', 1000),
('22511a39-e5d3-42ea-a2ef-76d824458532', 3500),
('67ad8c9c-2368-4fa6-9f14-2cb37aa31c35', 2000),
('58338d4f-266f-4131-bda8-37dca0251c3a', 3000),
('ff4ab67f-9b2f-4093-a1dc-4048c85e13eb', 2300),
('0158e92c-1624-4593-8b89-3e421b7cb311', 1000),
('e0619140-1e22-4361-ab40-21dba0a28da5', 1100),
('e6242f73-cb8c-46a8-887c-6aaaac07ab03', 2000),
('45f5ede8-f22a-4ad8-ba31-3d4ecf8b7ee1', 1300),
('3a021839-5ec9-40a5-b3a3-7ee18493c8c3', 300),
('e147919c-8630-46f6-b59b-efe0997d5b26', 200),
('f8adbd7f-5dd6-4c3b-a771-c7c0f532a6e6', 2200),
('9c46058c-5644-4c4f-8886-3e4262840507', 2500),
('d1e0f9c8-3915-41f2-85b5-c7eb72bb04c7', 400),
('89061419-42d4-48e5-8858-f6c1e9c8c862', 100),
('fc69bda6-5ca6-400f-b1c2-9ec33a7a836e', 500),
('ef4ab86f-0d59-4e07-bc78-e40685503556', 100),
('8b8ce912-ff37-46d1-9bb0-e7c49cf1a7d4', 100),
('53df40cd-ada0-4ee0-81f7-b80ebbfb0e67', 100),
('3c8b8f6b-3bf9-4ee0-9d6b-4526480aa098', 2700),
('6228a6be-3131-44f4-b467-e5e134b82457', 1500),
('b4f1e029-d5b4-484b-9ac8-61f4e66864cd', 1000),
('deccd94c-d8ee-452a-9775-95c53d6f0e7e', 2000),
('db3d351a-76fe-4ac9-bfe9-429bb6979f4f', 100),
('f5908e17-deed-41ad-a33e-92ce01b562cc', 2000),
('8ed50798-e673-4809-81ab-32563d3bed8a', 200),
('2dc20fbf-c5a8-400e-a37b-ba249eee9502', 500),
('5b2f6bd2-890b-4db4-99df-2c8fc743749f', 200),
('7e732440-3a0d-406e-b372-1c3a41e0e052', 200),
('2cb69049-dc04-4ae8-a7a0-50ef88ed1ea0', 100),
('ecd484ae-1042-4165-bd4b-af2b106e5d49', 250),
('e6dff50f-6fea-4f84-b9c5-30e2485b7e37', 50),
('0af59dbf-0ec7-4cc1-98cd-8dce42f258f0', 20000),
('ce9d0146-408d-4bb3-84ef-ec143c1a0d21', 10000),
('9c152b2f-1c07-4e48-af10-80e2dabd242f', 10000),
('63eea051-38b6-4d99-9f03-8a996b52f6cd', 9000),
('54cadd07-4232-493c-932d-93bc655febc8', 5500),
('453a9bec-3c44-4e3b-aaac-226ae723cedc', 3500),
('a1bc6dfd-774a-4233-881c-b7aeeb50efb8', 1200);

-- Data Harga Jual
INSERT INTO harga_jual (jenis_sampah_id, harga_satuan) VALUES
('a1bc6dfd-774a-4233-881c-b7aeeb50efb8', 1400),
('c2073a6f-aedd-4609-a50a-d7c8631c58cb', 1800),
('02886671-873b-4131-9192-f67132a47194', 1000),
('bfe31260-d0bc-45a1-9d8c-bf0fc879b036', 1000),
('4158cc3e-0146-48b5-975e-0abf21dc6251', 300),
('73df68f7-adeb-4ec5-945e-9529faad05aa', 200),
('5e572a4a-84a7-4ac8-aebf-1b4a2f9a3680', 50),
('5f01ef3f-63d8-4bd5-93ed-02d6dea8932b', 1500),
('b2168409-38aa-4c7e-8a2e-0e0f8b476423', 1300),
('22511a39-e5d3-42ea-a2ef-76d824458532', 4000),
('67ad8c9c-2368-4fa6-9f14-2cb37aa31c35', 2500),
('58338d4f-266f-4131-bda8-37dca0251c3a', 3300),
('ff4ab67f-9b2f-4093-a1dc-4048c85e13eb', 2600),
('0158e92c-1624-4593-8b89-3e421b7cb311', 1200),
('e0619140-1e22-4361-ab40-21dba0a28da5', 1500),
('e6242f73-cb8c-46a8-887c-6aaaac07ab03', 2500),
('45f5ede8-f22a-4ad8-ba31-3d4ecf8b7ee1', 1700),
('3a021839-5ec9-40a5-b3a3-7ee18493c8c3', 500),
('e147919c-8630-46f6-b59b-efe0997d5b26', 300),
('f8adbd7f-5dd6-4c3b-a771-c7c0f532a6e6', 2500),
('9c46058c-5644-4c4f-8886-3e4262840507', 3000),
('d1e0f9c8-3915-41f2-85b5-c7eb72bb04c7', 600),
('89061419-42d4-48e5-8858-f6c1e9c8c862', 200),
('fc69bda6-5ca6-400f-b1c2-9ec33a7a836e', 700),
('ef4ab86f-0d59-4e07-bc78-e40685503556', 100),
('8b8ce912-ff37-46d1-9bb0-e7c49cf1a7d4', 200),
('53df40cd-ada0-4ee0-81f7-b80ebbfb0e67', 50),
('3c8b8f6b-3bf9-4ee0-9d6b-4526480aa098', 3200),
('6228a6be-3131-44f4-b467-e5e134b82457', 2000),
('b4f1e029-d5b4-484b-9ac8-61f4e66864cd', 1300),
('deccd94c-d8ee-452a-9775-95c53d6f0e7e', 2300),
('db3d351a-76fe-4ac9-bfe9-429bb6979f4f', 200),
('f5908e17-deed-41ad-a33e-92ce01b562cc', 2500),
('8ed50798-e673-4809-81ab-32563d3bed8a', 300),
('2dc20fbf-c5a8-400e-a37b-ba249eee9502', 800),
('5b2f6bd2-890b-4db4-99df-2c8fc743749f', 300),
('7e732440-3a0d-406e-b372-1c3a41e0e052', 250),
('2cb69049-dc04-4ae8-a7a0-50ef88ed1ea0', 150),
('ecd484ae-1042-4165-bd4b-af2b106e5d49', 300),
('e6dff50f-6fea-4f84-b9c5-30e2485b7e37', 100),
('0af59dbf-0ec7-4cc1-98cd-8dce42f258f0', 25000),
('ce9d0146-408d-4bb3-84ef-ec143c1a0d21', 15000),
('9c152b2f-1c07-4e48-af10-80e2dabd242f', 11000),
('63eea051-38b6-4d99-9f03-8a996b52f6cd', 10000),
('54cadd07-4232-493c-932d-93bc655febc8', 6000),
('453a9bec-3c44-4e3b-aaac-226ae723cedc', 4000),
('a1bc6dfd-774a-4233-881c-b7aeeb50efb8', 1600);

-- Data Pengepul
INSERT INTO pengepul (id, nama_pengepul, alamat) VALUES
('89fa5faa-56db-4a6d-9358-fe5283c99e73', 'Mummahad XXX', 'Denpasar');

-- ============================================================
-- AKUN DEMO (email + password: admin123)
-- ID dibuat tetap agar idempotent bila seed dijalankan ulang.
-- ============================================================
CREATE EXTENSION IF NOT EXISTS pgcrypto;

INSERT INTO auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    recovery_sent_at, last_sign_in_at, raw_app_meta_data, raw_user_meta_data,
    created_at, updated_at, confirmation_token, email_change, email_change_token_new, recovery_token
) VALUES
('00000000-0000-0000-0000-000000000000', '00000000-0000-0000-0000-000000000001', 'authenticated', 'authenticated',
 'superadmin@example.com', crypt('admin123', gen_salt('bf')), now(),
 now(), now(), '{"provider":"email","providers":["email"]}',
 '{"nama":"Super Admin","role":"super_admin"}',
 now(), now(), '', '', '', ''),
('00000000-0000-0000-0000-000000000000', '00000000-0000-0000-0000-000000000002', 'authenticated', 'authenticated',
 'operator@example.com', crypt('admin123', gen_salt('bf')), now(),
 now(), now(), '{"provider":"email","providers":["email"]}',
 '{"nama":"Operator/Manager","role":"operator"}',
 now(), now(), '', '', '', ''),
('00000000-0000-0000-0000-000000000000', '00000000-0000-0000-0000-000000000003', 'authenticated', 'authenticated',
 'petugas.pasdalem@example.com', crypt('admin123', gen_salt('bf')), now(),
 now(), now(), '{"provider":"email","providers":["email"]}',
 '{"nama":"Petugas Unit Pasdalem","role":"petugas"}',
 now(), now(), '', '', '', '')
ON CONFLICT (id) DO UPDATE SET
    email = EXCLUDED.email,
    encrypted_password = EXCLUDED.encrypted_password,
    raw_user_meta_data = EXCLUDED.raw_user_meta_data,
    updated_at = now();

-- Selaraskan public.users (role/nama/unit) untuk ketiga akun demo.
INSERT INTO public.users (id, nama, role, unit_id) VALUES
('00000000-0000-0000-0000-000000000001', 'Super Admin', 'super_admin', NULL),
('00000000-0000-0000-0000-000000000002', 'Operator/Manager', 'operator', NULL),
('00000000-0000-0000-0000-000000000003', 'Petugas Unit Pasdalem', 'petugas', '372e5b4e-e856-4631-9e91-e66ac9d8d947')
ON CONFLICT (id) DO UPDATE SET
    nama = EXCLUDED.nama,
    role = EXCLUDED.role,
    unit_id = EXCLUDED.unit_id;
