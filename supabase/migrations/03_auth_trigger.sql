-- Trigger untuk membuat baris public.users secara otomatis saat ada auth.users baru.
-- Role/nama/unit dibaca dari raw_user_meta_data (fallback default).

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    INSERT INTO public.users (id, nama, role, unit_id, no_hp)
    VALUES (
        NEW.id,
        COALESCE(
            NEW.raw_user_meta_data->>'nama',
            NEW.raw_user_meta_data->>'full_name',
            split_part(NEW.email, '@', 1)
        ),
        COALESCE(NEW.raw_user_meta_data->>'role', 'petugas'),
        NULLIF(NEW.raw_user_meta_data->>'unit_id', '')::uuid,
        NEW.raw_user_meta_data->>'no_hp'
    )
    ON CONFLICT (id) DO NOTHING;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_new_user();
