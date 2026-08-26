CREATE TABLE IF NOT EXISTS public.system_settings (
    id smallint PRIMARY KEY CHECK (id = 1), -- Hanya boleh 1 baris
    nama_sistem text,
    tagline text,
    nama_desa text,
    kecamatan text,
    kabupaten text,
    alamat_lengkap text,
    kontak text,
    logo_url text,
    created_at timestamptz DEFAULT now(),
    updated_at timestamptz DEFAULT now()
);

-- Aturan Keamanan RLS
ALTER TABLE public.system_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Enable read access for all users on system_settings" 
ON public.system_settings FOR SELECT USING (true);

CREATE POLICY "Enable all access for super_admin on system_settings" 
ON public.system_settings FOR ALL TO authenticated USING (public.get_user_role() = 'super_admin');

-- Insert Data Awal
INSERT INTO public.system_settings (id, nama_sistem, tagline, nama_desa, kecamatan, kabupaten, alamat_lengkap, kontak)
VALUES (
    1, 
    'Bala Aga Asri', 
    'Bank Sampah Desa Belega', 
    'Desa Belega', 
    'Blahbatuh', 
    'Gianyar', 
    'Jl. Raya Belega, Kec. Blahbatuh', 
    '0812-3456-7890'
)
ON CONFLICT (id) DO NOTHING;
