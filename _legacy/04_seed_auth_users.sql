-- Seed akun demo (email + password: admin123).
-- Membuat auth.users lalu menyelaraskan public.users (role/nama/unit).
-- Pastikan seed_uuid.sql sudah dijalankan (agar unit UUID tersedia).

CREATE EXTENSION IF NOT EXISTS pgcrypto;

DO $$
DECLARE
    uid uuid;
    v_unit_pasdalem uuid := '372e5b4e-e856-4631-9e91-e66ac9d8d947';
BEGIN
    -- 1. Super Admin
    uid := gen_random_uuid();
    INSERT INTO auth.users (
        instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
        recovery_sent_at, last_sign_in_at, raw_app_meta_data, raw_user_meta_data,
        created_at, updated_at, confirmation_token, email_change, email_change_token_new, recovery_token
    ) VALUES (
        '00000000-0000-0000-0000-000000000000', uid, 'authenticated', 'authenticated',
        'superadmin@example.com', crypt('admin123', gen_salt('bf')), now(),
        now(), now(), '{"provider":"email","providers":["email"]}',
        '{"nama":"Super Admin","role":"super_admin"}',
        now(), now(), '', '', '', ''
    )
    ON CONFLICT (id) DO NOTHING;
    INSERT INTO public.users (id, nama, role, unit_id)
    VALUES (uid, 'Super Admin', 'super_admin', NULL)
    ON CONFLICT (id) DO UPDATE SET nama = EXCLUDED.nama, role = EXCLUDED.role, unit_id = EXCLUDED.unit_id;

    -- 2. Operator / Manager
    uid := gen_random_uuid();
    INSERT INTO auth.users (
        instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
        recovery_sent_at, last_sign_in_at, raw_app_meta_data, raw_user_meta_data,
        created_at, updated_at, confirmation_token, email_change, email_change_token_new, recovery_token
    ) VALUES (
        '00000000-0000-0000-0000-000000000000', uid, 'authenticated', 'authenticated',
        'operator@example.com', crypt('admin123', gen_salt('bf')), now(),
        now(), now(), '{"provider":"email","providers":["email"]}',
        '{"nama":"Operator/Manager","role":"operator"}',
        now(), now(), '', '', '', ''
    )
    ON CONFLICT (id) DO NOTHING;
    INSERT INTO public.users (id, nama, role, unit_id)
    VALUES (uid, 'Operator/Manager', 'operator', NULL)
    ON CONFLICT (id) DO UPDATE SET nama = EXCLUDED.nama, role = EXCLUDED.role, unit_id = EXCLUDED.unit_id;

    -- 3. Petugas Unit Pasdalem
    uid := gen_random_uuid();
    INSERT INTO auth.users (
        instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
        recovery_sent_at, last_sign_in_at, raw_app_meta_data, raw_user_meta_data,
        created_at, updated_at, confirmation_token, email_change, email_change_token_new, recovery_token
    ) VALUES (
        '00000000-0000-0000-0000-000000000000', uid, 'authenticated', 'authenticated',
        'petugas.pasdalem@example.com', crypt('admin123', gen_salt('bf')), now(),
        now(), now(), '{"provider":"email","providers":["email"]}',
        '{"nama":"Petugas Unit Pasdalem","role":"petugas"}',
        now(), now(), '', '', '', ''
    )
    ON CONFLICT (id) DO NOTHING;
    INSERT INTO public.users (id, nama, role, unit_id)
    VALUES (uid, 'Petugas Unit Pasdalem', 'petugas', v_unit_pasdalem)
    ON CONFLICT (id) DO UPDATE SET nama = EXCLUDED.nama, role = EXCLUDED.role, unit_id = EXCLUDED.unit_id;
END;
$$;
