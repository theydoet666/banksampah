-- ================================================================
-- Migration: 05_admin_create_user_rpc.sql
-- RPC Function untuk Super Admin menambahkan pengguna baru dari aplikasi
-- ================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;

CREATE OR REPLACE FUNCTION public.admin_tambah_pengguna(payload json)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, extensions
AS $$
DECLARE
    v_caller_role text;
    v_email text;
    v_password text;
    v_nama text;
    v_role text;
    v_unit_id uuid;
    v_no_hp text;
    v_must_change_password boolean;
    v_new_user_id uuid;
BEGIN
    -- 1. Verifikasi role pemanggil (hanya super_admin yang diizinkan)
    v_caller_role := public.get_user_role();
    IF v_caller_role IS DISTINCT FROM 'super_admin' THEN
        RETURN json_build_object('success', false, 'message', 'Hanya Super Admin yang diizinkan menambahkan pengguna baru.');
    END IF;

    -- 2. Parsing payload
    v_email := lower(trim(COALESCE(payload->>'email', '')));
    v_password := COALESCE(payload->>'password', '');
    v_nama := trim(COALESCE(payload->>'nama', ''));
    v_role := COALESCE(payload->>'role', 'petugas');
    v_unit_id := NULLIF(payload->>'unit_id', '')::uuid;
    v_no_hp := NULLIF(trim(COALESCE(payload->>'no_hp', '')), '');
    v_must_change_password := COALESCE((payload->>'must_change_password')::boolean, true);

    -- 3. Validasi
    IF v_email = '' OR v_email NOT LIKE '%@%.%' THEN
        RETURN json_build_object('success', false, 'message', 'Format email tidak valid.');
    END IF;

    IF length(v_password) < 6 THEN
        RETURN json_build_object('success', false, 'message', 'Password minimal 6 karakter.');
    END IF;

    IF v_nama = '' THEN
        RETURN json_build_object('success', false, 'message', 'Nama pengguna wajib diisi.');
    END IF;

    IF v_role NOT IN ('super_admin', 'operator', 'petugas') THEN
        RETURN json_build_object('success', false, 'message', 'Role pengguna tidak valid.');
    END IF;

    IF v_role = 'petugas' AND v_unit_id IS NULL THEN
        RETURN json_build_object('success', false, 'message', 'Pengguna dengan role Petugas wajib memilih Unit.');
    END IF;

    -- Cek duplikasi email di auth.users
    IF EXISTS (SELECT 1 FROM auth.users WHERE email = v_email) THEN
        RETURN json_build_object('success', false, 'message', 'Email ' || v_email || ' sudah terdaftar di sistem.');
    END IF;

    -- 4. Generate UUID baru
    v_new_user_id := gen_random_uuid();

    -- 5. Insert ke auth.users (menggunakan extensions.crypt & extensions.gen_salt)
    INSERT INTO auth.users (
        instance_id,
        id,
        aud,
        role,
        email,
        encrypted_password,
        email_confirmed_at,
        raw_app_meta_data,
        raw_user_meta_data,
        created_at,
        updated_at,
        confirmation_token,
        email_change,
        email_change_token_new,
        recovery_token
    ) VALUES (
        '00000000-0000-0000-0000-000000000000',
        v_new_user_id,
        'authenticated',
        'authenticated',
        v_email,
        extensions.crypt(v_password, extensions.gen_salt('bf')),
        now(),
        '{"provider":"email","providers":["email"]}',
        json_build_object(
            'nama', v_nama,
            'role', v_role,
            'unit_id', v_unit_id,
            'no_hp', v_no_hp,
            'must_change_password', v_must_change_password
        ),
        now(),
        now(),
        '', '', '', ''
    );

    -- 6. Insert / sync ke public.users
    INSERT INTO public.users (
        id,
        nama,
        role,
        unit_id,
        no_hp,
        status,
        must_change_password
    ) VALUES (
        v_new_user_id,
        v_nama,
        v_role,
        CASE WHEN v_role = 'petugas' THEN v_unit_id ELSE NULL END,
        v_no_hp,
        'aktif',
        v_must_change_password
    )
    ON CONFLICT (id) DO UPDATE SET
        nama = EXCLUDED.nama,
        role = EXCLUDED.role,
        unit_id = EXCLUDED.unit_id,
        no_hp = EXCLUDED.no_hp,
        status = 'aktif',
        must_change_password = EXCLUDED.must_change_password;

    RETURN json_build_object(
        'success', true,
        'message', 'Pengguna ' || v_nama || ' (' || v_email || ') berhasil didaftarkan.',
        'user_id', v_new_user_id
    );
EXCEPTION
    WHEN OTHERS THEN
        RETURN json_build_object('success', false, 'message', 'Gagal menambahkan pengguna: ' || SQLERRM);
END;
$$;
