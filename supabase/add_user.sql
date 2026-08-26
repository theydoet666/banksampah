-- ============================================================
-- TAMBAH PENGGUNA BARU (contoh: petugas)
-- Edit nilai di bawah ini sesuai kebutuhan, lalu Run.
-- Trigger on_auth_user_created akan otomatis membuat baris di
-- public.users; script ini lalu menyelaraskan role & unit.
-- ============================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

DO $$
DECLARE
    v_email    text := 'petugas.selat@example.com';
    v_password text := 'admin123';
    v_nama     text := 'Petugas Unit Selat';
    v_role     text := 'petugas';  -- super_admin | operator | petugas
    v_unit_id  uuid := '43508263-2f67-4cd1-b192-295771c76972'; -- NULL untuk super_admin/operator
    v_id       uuid := gen_random_uuid();
BEGIN
    INSERT INTO auth.users (
        instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
        recovery_sent_at, last_sign_in_at, raw_app_meta_data, raw_user_meta_data,
        created_at, updated_at, confirmation_token, email_change, email_change_token_new, recovery_token
    ) VALUES (
        '00000000-0000-0000-0000-000000000000', v_id, 'authenticated', 'authenticated',
        v_email, crypt(v_password, gen_salt('bf')), now(),
        now(), now(), '{"provider":"email","providers":["email"]}',
        json_build_object('nama', v_nama, 'role', v_role),
        now(), now(), '', '', '', ''
    );

    INSERT INTO public.users (id, nama, role, unit_id)
    VALUES (v_id, v_nama, v_role, v_unit_id)
    ON CONFLICT (id) DO UPDATE
        SET nama = EXCLUDED.nama, role = EXCLUDED.role, unit_id = EXCLUDED.unit_id;
END;
$$;

-- ============================================================
-- DAFTAR unit_id (untuk kolom v_unit_id di atas):
--   Unit Pasdalem        : 372e5b4e-e856-4631-9e91-e66ac9d8d947
--   Unit Selat           : 43508263-2f67-4cd1-b192-295771c76972
--   Unit Kebon Kelod     : 7473e918-c3f8-46e9-b5b0-2ed59b5f175b
--   Unit Kebon Kaja      : 81733816-5c4a-4384-885c-6dc9db8905fa
--   Unit Belega Kanginan : 2033e050-edab-43dc-b8bc-1353cd5d3d1f
--   Unit Jasri 1         : 2218b221-522e-4bcc-9436-0def2ea881c5
--   Unit Jasri 2         : 8b6f3d9d-93f9-43d6-ad58-93d8a866cb7d
-- ============================================================
