-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Create Tables

CREATE TABLE public.units (
    id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
    nama_unit text NOT NULL,
    banjar text NOT NULL,
    alamat text,
    penanggung_jawab text,
    kontak text,
    status text DEFAULT 'aktif',
    created_at timestamptz DEFAULT now(),
    updated_at timestamptz DEFAULT now()
);

-- users references auth.users which is in the auth schema
CREATE TABLE public.users (
    id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    nama text NOT NULL,
    role text CHECK (role IN ('super_admin', 'petugas', 'operator')),
    unit_id uuid REFERENCES public.units(id),
    no_hp text,
    status text DEFAULT 'aktif',
    must_change_password boolean DEFAULT true,
    password_changed_at timestamptz DEFAULT NULL,
    created_at timestamptz DEFAULT now()
);

CREATE TABLE public.nasabah (
    id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
    nama text NOT NULL,
    alamat text,
    no_hp text,
    nik text,
    tanggal_daftar_pertama date DEFAULT CURRENT_DATE,
    status text DEFAULT 'aktif',
    created_at timestamptz DEFAULT now()
);

CREATE TABLE public.nasabah_unit (
    id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
    nasabah_id uuid REFERENCES public.nasabah(id),
    unit_id uuid REFERENCES public.units(id),
    kode_nasabah_unit text UNIQUE,
    saldo_saat_ini numeric DEFAULT 0 CHECK (saldo_saat_ini >= 0),
    tanggal_daftar date DEFAULT CURRENT_DATE,
    status text DEFAULT 'aktif',
    created_at timestamptz DEFAULT now(),
    UNIQUE (nasabah_id, unit_id)
);

CREATE TABLE public.kategori_sampah (
    id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
    nama_kategori text NOT NULL,
    deskripsi text,
    kelompok_lh text CHECK (kelompok_lh IN ('organik', 'anorganik', 'residu')),
    status text DEFAULT 'aktif'
);

CREATE TABLE public.jenis_sampah (
    id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
    kategori_id uuid REFERENCES public.kategori_sampah(id),
    nama_jenis text NOT NULL,
    satuan text DEFAULT 'kg',
    status text DEFAULT 'aktif'
);

CREATE TABLE public.harga_beli (
    id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
    jenis_sampah_id uuid REFERENCES public.jenis_sampah(id),
    harga_satuan numeric NOT NULL,
    tanggal_berlaku date NOT NULL DEFAULT CURRENT_DATE,
    dibuat_oleh uuid REFERENCES public.users(id),
    created_at timestamptz DEFAULT now()
);

CREATE TABLE public.harga_jual (
    id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
    jenis_sampah_id uuid REFERENCES public.jenis_sampah(id),
    harga_satuan numeric NOT NULL,
    tanggal_berlaku date NOT NULL DEFAULT CURRENT_DATE,
    dibuat_oleh uuid REFERENCES public.users(id),
    created_at timestamptz DEFAULT now()
);

CREATE TABLE public.pengepul (
    id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
    nama_pengepul text NOT NULL,
    alamat text,
    kontak text,
    catatan text,
    status text DEFAULT 'aktif'
);

CREATE TABLE public.transaksi_beli (
    id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
    kode_transaksi text UNIQUE NOT NULL,
    nasabah_unit_id uuid REFERENCES public.nasabah_unit(id),
    unit_id uuid REFERENCES public.units(id),
    petugas_id uuid REFERENCES public.users(id),
    tanggal_transaksi timestamptz DEFAULT now(),
    total_berat numeric DEFAULT 0,
    total_nilai numeric DEFAULT 0,
    status text DEFAULT 'selesai',
    catatan text
);

CREATE TABLE public.transaksi_beli_detail (
    id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
    transaksi_beli_id uuid REFERENCES public.transaksi_beli(id),
    jenis_sampah_id uuid REFERENCES public.jenis_sampah(id),
    berat_kg numeric NOT NULL,
    harga_satuan numeric NOT NULL,
    subtotal numeric NOT NULL
);

CREATE TABLE public.transaksi_jual (
    id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
    kode_transaksi text UNIQUE NOT NULL,
    pengepul_id uuid REFERENCES public.pengepul(id),
    unit_id uuid REFERENCES public.units(id),
    operator_id uuid REFERENCES public.users(id),
    tanggal_transaksi timestamptz DEFAULT now(),
    total_berat numeric DEFAULT 0,
    total_nilai numeric DEFAULT 0,
    status text DEFAULT 'selesai',
    catatan text
);

CREATE TABLE public.transaksi_jual_detail (
    id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
    transaksi_jual_id uuid REFERENCES public.transaksi_jual(id),
    jenis_sampah_id uuid REFERENCES public.jenis_sampah(id),
    berat_kg numeric NOT NULL,
    harga_satuan numeric NOT NULL,
    subtotal numeric NOT NULL
);

CREATE TABLE public.stok_sampah (
    id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
    unit_id uuid REFERENCES public.units(id),
    jenis_sampah_id uuid REFERENCES public.jenis_sampah(id),
    berat_tersedia numeric DEFAULT 0 CHECK (berat_tersedia >= 0),
    updated_at timestamptz DEFAULT now(),
    UNIQUE (unit_id, jenis_sampah_id)
);

CREATE TABLE public.mutasi_saldo (
    id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
    nasabah_unit_id uuid REFERENCES public.nasabah_unit(id),
    jenis_mutasi text CHECK (jenis_mutasi IN ('kredit_setoran', 'debit_penarikan', 'penyesuaian')),
    jumlah numeric NOT NULL,
    saldo_akhir numeric NOT NULL,
    referensi_tabel text,
    referensi_id uuid,
    tanggal timestamptz DEFAULT now()
);

CREATE TABLE public.pengajuan_penarikan (
    id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
    kode_pengajuan text UNIQUE NOT NULL,
    nasabah_unit_id uuid REFERENCES public.nasabah_unit(id),
    unit_id uuid REFERENCES public.units(id),
    diajukan_oleh uuid REFERENCES public.users(id),
    jumlah numeric NOT NULL,
    metode text CHECK (metode IN ('tunai', 'transfer')),
    tanggal_pengajuan timestamptz DEFAULT now(),
    status text DEFAULT 'menunggu_persetujuan',
    diproses_oleh uuid REFERENCES public.users(id),
    tanggal_diproses timestamptz,
    alasan_penolakan text
);

-- 2. Helper functions for RLS

CREATE OR REPLACE FUNCTION public.get_user_role()
RETURNS text
LANGUAGE sql SECURITY DEFINER
SET search_path = public
AS $$
    SELECT role FROM public.users WHERE id = auth.uid();
$$;

CREATE OR REPLACE FUNCTION public.get_user_unit()
RETURNS uuid
LANGUAGE sql SECURITY DEFINER
SET search_path = public
AS $$
    SELECT unit_id FROM public.users WHERE id = auth.uid();
$$;

-- 3. Row Level Security (RLS) Setup

-- Enable RLS for all tables
ALTER TABLE public.units ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.nasabah ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.nasabah_unit ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kategori_sampah ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.jenis_sampah ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.harga_beli ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.harga_jual ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pengepul ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transaksi_beli ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transaksi_beli_detail ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transaksi_jual ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transaksi_jual_detail ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stok_sampah ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mutasi_saldo ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pengajuan_penarikan ENABLE ROW LEVEL SECURITY;

-- 4. RLS Policies

-- For Reference Tables (units, kategori_sampah, jenis_sampah, harga_beli, harga_jual, pengepul)
-- READ: Everyone authenticated
-- WRITE: Only super_admin

CREATE POLICY "Enable read access for all authenticated users on units" ON public.units FOR SELECT TO authenticated USING (true);
CREATE POLICY "Enable all access for super_admin on units" ON public.units FOR ALL TO authenticated USING (public.get_user_role() = 'super_admin');

CREATE POLICY "Enable read access for all authenticated users on kategori_sampah" ON public.kategori_sampah FOR SELECT TO authenticated USING (true);
CREATE POLICY "Enable all access for super_admin on kategori_sampah" ON public.kategori_sampah FOR ALL TO authenticated USING (public.get_user_role() = 'super_admin');

CREATE POLICY "Enable read access for all authenticated users on jenis_sampah" ON public.jenis_sampah FOR SELECT TO authenticated USING (true);
CREATE POLICY "Enable all access for super_admin on jenis_sampah" ON public.jenis_sampah FOR ALL TO authenticated USING (public.get_user_role() = 'super_admin');

CREATE POLICY "Enable read access for all authenticated users on harga_beli" ON public.harga_beli FOR SELECT TO authenticated USING (true);
CREATE POLICY "Enable all access for super_admin on harga_beli" ON public.harga_beli FOR ALL TO authenticated USING (public.get_user_role() = 'super_admin');

CREATE POLICY "Enable read access for all authenticated users on harga_jual" ON public.harga_jual FOR SELECT TO authenticated USING (true);
CREATE POLICY "Enable all access for super_admin on harga_jual" ON public.harga_jual FOR ALL TO authenticated USING (public.get_user_role() = 'super_admin');

CREATE POLICY "Enable read access for all authenticated users on pengepul" ON public.pengepul FOR SELECT TO authenticated USING (true);
CREATE POLICY "Enable all access for super_admin on pengepul" ON public.pengepul FOR ALL TO authenticated USING (public.get_user_role() = 'super_admin');

-- Users Table
CREATE POLICY "Enable read access for own user and super_admin" ON public.users FOR SELECT TO authenticated USING (auth.uid() = id OR public.get_user_role() = 'super_admin' OR public.get_user_role() = 'operator');
CREATE POLICY "Enable all access for super_admin on users" ON public.users FOR ALL TO authenticated USING (public.get_user_role() = 'super_admin');

-- Nasabah & Nasabah Unit & Stok Sampah
-- Petugas: read/write in their own unit. Operator/Super Admin: all access.
-- Nasabah hanya bisa dibaca petugas pada unitnya sendiri (lewat nasabah_unit),
-- super_admin & operator melihat semua.
CREATE POLICY "Enable read for petugas in own unit, all for admin/operator on nasabah" ON public.nasabah FOR SELECT TO authenticated USING (
    public.get_user_role() IN ('super_admin', 'operator')
    OR EXISTS (
        SELECT 1 FROM public.nasabah_unit nu
        WHERE nu.nasabah_id = id
          AND public.get_user_role() = 'petugas'
          AND nu.unit_id = public.get_user_unit()
    )
);
CREATE POLICY "Enable insert/update for petugas (any) and super_admin on nasabah" ON public.nasabah FOR ALL TO authenticated USING (public.get_user_role() IN ('petugas', 'super_admin', 'operator'));

CREATE POLICY "Enable read for petugas in own unit, all for admin/operator on nasabah_unit" ON public.nasabah_unit FOR SELECT TO authenticated USING (
    (public.get_user_role() = 'petugas' AND unit_id = public.get_user_unit()) OR
    (public.get_user_role() IN ('super_admin', 'operator'))
);
CREATE POLICY "Enable write for petugas in own unit, all for admin/operator on nasabah_unit" ON public.nasabah_unit FOR ALL TO authenticated USING (
    (public.get_user_role() = 'petugas' AND unit_id = public.get_user_unit()) OR
    (public.get_user_role() IN ('super_admin', 'operator'))
);

CREATE POLICY "Enable read for petugas in own unit, all for admin/operator on stok_sampah" ON public.stok_sampah FOR SELECT TO authenticated USING (
    (public.get_user_role() = 'petugas' AND unit_id = public.get_user_unit()) OR
    (public.get_user_role() IN ('super_admin', 'operator'))
);
CREATE POLICY "Enable write for petugas in own unit, all for admin/operator on stok_sampah" ON public.stok_sampah FOR ALL TO authenticated USING (
    (public.get_user_role() = 'petugas' AND unit_id = public.get_user_unit()) OR
    (public.get_user_role() IN ('super_admin', 'operator'))
);

-- Transaksi Beli
CREATE POLICY "Enable read for petugas in own unit, all for admin/operator on transaksi_beli" ON public.transaksi_beli FOR SELECT TO authenticated USING (
    (public.get_user_role() = 'petugas' AND unit_id = public.get_user_unit()) OR
    (public.get_user_role() IN ('super_admin', 'operator'))
);
CREATE POLICY "Enable write for petugas in own unit, all for admin/operator on transaksi_beli" ON public.transaksi_beli FOR ALL TO authenticated USING (
    (public.get_user_role() = 'petugas' AND unit_id = public.get_user_unit()) OR
    (public.get_user_role() IN ('super_admin', 'operator'))
);

CREATE POLICY "Enable read/write for transaksi_beli_detail based on parent" ON public.transaksi_beli_detail FOR ALL TO authenticated USING (
    EXISTS (
        SELECT 1 FROM public.transaksi_beli tb 
        WHERE tb.id = transaksi_beli_id AND (
            (public.get_user_role() = 'petugas' AND tb.unit_id = public.get_user_unit()) OR
            (public.get_user_role() IN ('super_admin', 'operator'))
        )
    )
);

-- Transaksi Jual
CREATE POLICY "Enable read for petugas in own unit, all for admin/operator on transaksi_jual" ON public.transaksi_jual FOR SELECT TO authenticated USING (
    (public.get_user_role() = 'petugas' AND unit_id = public.get_user_unit()) OR
    (public.get_user_role() IN ('super_admin', 'operator'))
);
CREATE POLICY "Enable write for admin/operator on transaksi_jual" ON public.transaksi_jual FOR ALL TO authenticated USING (
    public.get_user_role() IN ('super_admin', 'operator')
);

CREATE POLICY "Enable read/write for transaksi_jual_detail based on parent" ON public.transaksi_jual_detail FOR ALL TO authenticated USING (
    EXISTS (
        SELECT 1 FROM public.transaksi_jual tj 
        WHERE tj.id = transaksi_jual_id AND (
            (public.get_user_role() = 'petugas' AND tj.unit_id = public.get_user_unit()) OR
            (public.get_user_role() IN ('super_admin', 'operator'))
        )
    )
);

-- Mutasi Saldo
CREATE POLICY "Enable read for petugas in own unit, all for admin/operator on mutasi_saldo" ON public.mutasi_saldo FOR SELECT TO authenticated USING (
    EXISTS (
        SELECT 1 FROM public.nasabah_unit nu
        WHERE nu.id = nasabah_unit_id AND (
            (public.get_user_role() = 'petugas' AND nu.unit_id = public.get_user_unit()) OR
            (public.get_user_role() IN ('super_admin', 'operator'))
        )
    )
);
CREATE POLICY "Enable write for admin/operator on mutasi_saldo" ON public.mutasi_saldo FOR ALL TO authenticated USING (
    public.get_user_role() IN ('super_admin', 'operator')
);

-- Pengajuan Penarikan
CREATE POLICY "Enable read for petugas in own unit, all for admin/operator on pengajuan_penarikan" ON public.pengajuan_penarikan FOR SELECT TO authenticated USING (
    (public.get_user_role() = 'petugas' AND unit_id = public.get_user_unit()) OR
    (public.get_user_role() IN ('super_admin', 'operator'))
);
CREATE POLICY "Enable write for petugas in own unit, all for admin/operator on pengajuan_penarikan" ON public.pengajuan_penarikan FOR ALL TO authenticated USING (
    (public.get_user_role() = 'petugas' AND unit_id = public.get_user_unit()) OR
    (public.get_user_role() IN ('super_admin', 'operator'))
);

-- Aktifkan Supabase Realtime untuk notifikasi
ALTER PUBLICATION supabase_realtime ADD TABLE public.pengajuan_penarikan;
