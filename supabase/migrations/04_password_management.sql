-- ================================================================
-- Migration: 04_password_management.sql
-- Menambahkan kolom dan kebijakan untuk password sementara & ganti password
-- ================================================================

-- 1. Tambah kolom flag ganti password dan timestamp di tabel public.users
ALTER TABLE public.users 
ADD COLUMN IF NOT EXISTS must_change_password boolean DEFAULT true,
ADD COLUMN IF NOT EXISTS password_changed_at timestamptz DEFAULT NULL;

COMMENT ON COLUMN public.users.must_change_password IS 'True jika akun menggunakan password sementara dan wajib mengganti password';
COMMENT ON COLUMN public.users.password_changed_at IS 'Waktu terakhir user mengganti password';

-- 2. Pastikan authenticated users dapat meng-update profile / status password mereka sendiri
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'users' 
        AND policyname = 'Enable update for own user on users'
    ) THEN
        CREATE POLICY "Enable update for own user on users" 
        ON public.users 
        FOR UPDATE 
        TO authenticated 
        USING (auth.uid() = id)
        WITH CHECK (auth.uid() = id);
    END IF;
END $$;

-- 3. Update trigger handle_new_user agar menyertakan default must_change_password = true
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    INSERT INTO public.users (
        id, 
        nama, 
        role, 
        unit_id, 
        no_hp,
        must_change_password
    )
    VALUES (
        NEW.id,
        COALESCE(
            NEW.raw_user_meta_data->>'nama',
            NEW.raw_user_meta_data->>'full_name',
            split_part(NEW.email, '@', 1)
        ),
        COALESCE(NEW.raw_user_meta_data->>'role', 'petugas'),
        NULLIF(NEW.raw_user_meta_data->>'unit_id', '')::uuid,
        NEW.raw_user_meta_data->>'no_hp',
        COALESCE((NEW.raw_user_meta_data->>'must_change_password')::boolean, true)
    )
    ON CONFLICT (id) DO UPDATE SET
        must_change_password = EXCLUDED.must_change_password
    WHERE public.users.id = EXCLUDED.id;
    RETURN NEW;
END;
$$;
