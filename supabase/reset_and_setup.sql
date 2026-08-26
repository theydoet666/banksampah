-- ============================================================
-- RESET DATABASE (data uji coba) lalu setup ulang
-- PERINGATAN: menghapus SEMUA tabel & data di schema public
-- (auth.users TIDAK ikut dihapus, kecuali 3 akun demo contoh).
-- ============================================================

-- 1. Hapus trigger & fungsi
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP FUNCTION IF EXISTS public.handle_new_user() CASCADE;
DROP FUNCTION IF EXISTS public.get_user_role() CASCADE;
DROP FUNCTION IF EXISTS public.get_user_unit() CASCADE;
DROP FUNCTION IF EXISTS public.simpan_transaksi_beli(json) CASCADE;
DROP FUNCTION IF EXISTS public.simpan_transaksi_jual(json) CASCADE;
DROP FUNCTION IF EXISTS public.proses_approval_penarikan(json) CASCADE;

-- 2. Hapus semua tabel di schema public
DROP TABLE IF EXISTS
  public.mutasi_saldo,
  public.pengajuan_penarikan,
  public.transaksi_jual_detail,
  public.transaksi_jual,
  public.transaksi_beli_detail,
  public.transaksi_beli,
  public.stok_sampah,
  public.harga_jual,
  public.harga_beli,
  public.jenis_sampah,
  public.kategori_sampah,
  public.nasabah_unit,
  public.nasabah,
  public.pengepul,
  public.users,
  public.units,
  public.system_settings
CASCADE;

-- 3. Hapus akun demo lama agar tidak duplikat setelah reseed
DELETE FROM auth.users WHERE email IN (
  'superadmin@example.com',
  'operator@example.com',
  'petugas.pasdalem@example.com'
);

-- ============ SETUP MULAI DARI SINI (00 -> 01 -> 02 -> 03 -> seed) ============

-- ============================================================
-- BANK SAMPAH BAA - SETUP LENGKAP (satu file)
-- Jalankan SEKALI di SQL Editor Supabase pada database yang
-- masih KOSONG. Urutan: 00 schema/RLS -> 01 RPC -> 02 settings
-- -> 03 trigger auth -> seed (master data + akun demo).
-- ============================================================

-- ================= supabase\migrations\00_init_schema.sql =================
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


-- ================= supabase\migrations\01_rpc_functions.sql =================
CREATE OR REPLACE FUNCTION public.simpan_transaksi_beli(payload json)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_tb_id uuid;
    v_total_berat numeric := 0;
    v_total_nilai numeric := 0;
    v_nasabah_unit_id uuid;
    v_unit_id uuid;
    v_detail json;
    v_role text;
BEGIN
    -- Validasi hak akses
    v_role := public.get_user_role();
    IF v_role NOT IN ('petugas', 'super_admin') THEN
        RAISE EXCEPTION 'Anda tidak memiliki akses untuk transaksi beli.';
    END IF;

    -- Extract main fields
    v_nasabah_unit_id := (payload->>'nasabah_unit_id')::uuid;
    v_unit_id := (payload->>'unit_id')::uuid;

    -- Petugas hanya boleh input di unitnya sendiri
    IF v_role = 'petugas' AND v_unit_id IS DISTINCT FROM public.get_user_unit() THEN
        RAISE EXCEPTION 'Petugas hanya dapat input transaksi di unitnya sendiri.';
    END IF;
    
    -- Insert Header
    INSERT INTO public.transaksi_beli (
        kode_transaksi,
        nasabah_unit_id,
        unit_id,
        petugas_id,
        tanggal_transaksi,
        catatan,
        total_berat,
        total_nilai
    ) VALUES (
        payload->>'kode_transaksi',
        v_nasabah_unit_id,
        v_unit_id,
        auth.uid(),
        COALESCE((payload->>'tanggal_transaksi')::timestamptz, now()),
        payload->>'catatan',
        0, 0
    ) RETURNING id INTO v_tb_id;

    -- Loop details
    FOR v_detail IN SELECT * FROM json_array_elements(payload->'details')
    LOOP
        -- Insert Detail
        INSERT INTO public.transaksi_beli_detail (
            transaksi_beli_id,
            jenis_sampah_id,
            berat_kg,
            harga_satuan,
            subtotal
        ) VALUES (
            v_tb_id,
            (v_detail->>'jenis_sampah_id')::uuid,
            (v_detail->>'berat_kg')::numeric,
            (v_detail->>'harga_satuan')::numeric,
            (v_detail->>'subtotal')::numeric
        );

        -- Update Stok
        INSERT INTO public.stok_sampah (unit_id, jenis_sampah_id, berat_tersedia, updated_at)
        VALUES (
            v_unit_id, 
            (v_detail->>'jenis_sampah_id')::uuid, 
            (v_detail->>'berat_kg')::numeric,
            now()
        )
        ON CONFLICT (unit_id, jenis_sampah_id) 
        DO UPDATE SET 
            berat_tersedia = public.stok_sampah.berat_tersedia + EXCLUDED.berat_tersedia,
            updated_at = now();

        -- Accumulate totals
        v_total_berat := v_total_berat + (v_detail->>'berat_kg')::numeric;
        v_total_nilai := v_total_nilai + (v_detail->>'subtotal')::numeric;
    END LOOP;

    -- Update header totals
    UPDATE public.transaksi_beli 
    SET total_berat = v_total_berat, total_nilai = v_total_nilai
    WHERE id = v_tb_id;

    -- Update Nasabah Unit Saldo (Mutasi saldo untuk transaksi beli ditangani secara implisit dalam saldo, 
    -- atau sesuai skema, kita bisa menambah baris ke mutasi_saldo jika dibutuhkan. PRD menyebutkan mutasi kredit dari setoran).
    -- Mari kita insert juga ke mutasi_saldo agar lengkap jejaknya.
    
    -- Update Nasabah Unit Saldo
    UPDATE public.nasabah_unit
    SET saldo_saat_ini = saldo_saat_ini + v_total_nilai
    WHERE id = v_nasabah_unit_id;

    INSERT INTO public.mutasi_saldo (
        nasabah_unit_id,
        jenis_mutasi,
        jumlah,
        saldo_akhir,
        referensi_tabel,
        referensi_id
    )
    SELECT 
        v_nasabah_unit_id,
        'kredit_setoran',
        v_total_nilai,
        saldo_saat_ini, -- The updated saldo is returned implicitly if we do this after update, but let's just pull it
        'transaksi_beli',
        v_tb_id
    FROM public.nasabah_unit WHERE id = v_nasabah_unit_id;

    RETURN json_build_object(
        'success', true,
        'data', json_build_object('transaksi_beli_id', v_tb_id, 'total_nilai', v_total_nilai)
    );

EXCEPTION WHEN OTHERS THEN
    RETURN json_build_object('success', false, 'message', SQLERRM);
END;
$$;


CREATE OR REPLACE FUNCTION public.simpan_transaksi_jual(payload json)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_tj_id uuid;
    v_total_berat numeric := 0;
    v_total_nilai numeric := 0;
    v_unit_id uuid;
    v_detail json;
    v_stok_tersedia numeric;
    v_role text;
BEGIN
    -- Validasi hak akses
    v_role := public.get_user_role();
    IF v_role NOT IN ('operator', 'super_admin') THEN
        RAISE EXCEPTION 'Anda tidak memiliki akses untuk transaksi jual.';
    END IF;

    v_unit_id := (payload->>'unit_id')::uuid;
    
    -- Insert Header
    INSERT INTO public.transaksi_jual (
        kode_transaksi,
        pengepul_id,
        unit_id,
        operator_id,
        tanggal_transaksi,
        catatan,
        total_berat,
        total_nilai
    ) VALUES (
        payload->>'kode_transaksi',
        (payload->>'pengepul_id')::uuid,
        v_unit_id,
        auth.uid(),
        COALESCE((payload->>'tanggal_transaksi')::timestamptz, now()),
        payload->>'catatan',
        0, 0
    ) RETURNING id INTO v_tj_id;

    -- Loop details
    FOR v_detail IN SELECT * FROM json_array_elements(payload->'details')
    LOOP
        -- Check Stok
        SELECT berat_tersedia INTO v_stok_tersedia 
        FROM public.stok_sampah 
        WHERE unit_id = v_unit_id AND jenis_sampah_id = (v_detail->>'jenis_sampah_id')::uuid;

        IF v_stok_tersedia IS NULL OR v_stok_tersedia < (v_detail->>'berat_kg')::numeric THEN
            RAISE EXCEPTION 'Stok sampah jenis % tidak mencukupi.', (v_detail->>'jenis_sampah_id');
        END IF;

        -- Insert Detail
        INSERT INTO public.transaksi_jual_detail (
            transaksi_jual_id,
            jenis_sampah_id,
            berat_kg,
            harga_satuan,
            subtotal
        ) VALUES (
            v_tj_id,
            (v_detail->>'jenis_sampah_id')::uuid,
            (v_detail->>'berat_kg')::numeric,
            (v_detail->>'harga_satuan')::numeric,
            (v_detail->>'subtotal')::numeric
        );

        -- Update Stok
        UPDATE public.stok_sampah 
        SET berat_tersedia = berat_tersedia - (v_detail->>'berat_kg')::numeric,
            updated_at = now()
        WHERE unit_id = v_unit_id AND jenis_sampah_id = (v_detail->>'jenis_sampah_id')::uuid;

        -- Accumulate totals
        v_total_berat := v_total_berat + (v_detail->>'berat_kg')::numeric;
        v_total_nilai := v_total_nilai + (v_detail->>'subtotal')::numeric;
    END LOOP;

    -- Update header totals
    UPDATE public.transaksi_jual 
    SET total_berat = v_total_berat, total_nilai = v_total_nilai
    WHERE id = v_tj_id;

    RETURN json_build_object(
        'success', true,
        'data', json_build_object('transaksi_jual_id', v_tj_id, 'total_nilai', v_total_nilai)
    );

EXCEPTION WHEN OTHERS THEN
    RETURN json_build_object('success', false, 'message', SQLERRM);
END;
$$;


CREATE OR REPLACE FUNCTION public.proses_approval_penarikan(payload json)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_pengajuan_id uuid;
    v_status_baru text;
    v_diproses_oleh uuid;
    v_alasan text;
    
    v_pengajuan_rec record;
    v_saldo_saat_ini numeric;
    v_role text;
BEGIN
    -- Validasi hak akses
    v_role := public.get_user_role();
    IF v_role NOT IN ('operator', 'super_admin') THEN
        RAISE EXCEPTION 'Anda tidak memiliki akses untuk memproses penarikan.';
    END IF;

    v_pengajuan_id := (payload->>'pengajuan_id')::uuid;
    v_status_baru := payload->>'status'; -- 'disetujui' or 'ditolak'
    v_diproses_oleh := auth.uid();
    v_alasan := payload->>'alasan_penolakan';

    -- Lock the row
    SELECT * INTO v_pengajuan_rec 
    FROM public.pengajuan_penarikan 
    WHERE id = v_pengajuan_id 
    FOR UPDATE;

    IF v_pengajuan_rec.id IS NULL THEN
        RAISE EXCEPTION 'Pengajuan tidak ditemukan.';
    END IF;

    IF v_pengajuan_rec.status != 'menunggu_persetujuan' THEN
        RAISE EXCEPTION 'Pengajuan ini sudah diproses.';
    END IF;

    IF v_status_baru = 'disetujui' THEN
        -- Check Saldo
        SELECT saldo_saat_ini INTO v_saldo_saat_ini
        FROM public.nasabah_unit
        WHERE id = v_pengajuan_rec.nasabah_unit_id
        FOR UPDATE;

        IF v_saldo_saat_ini < v_pengajuan_rec.jumlah THEN
            RAISE EXCEPTION 'Saldo nasabah tidak mencukupi untuk penarikan ini.';
        END IF;

        -- Update pengajuan
        UPDATE public.pengajuan_penarikan
        SET status = 'disetujui', diproses_oleh = v_diproses_oleh, tanggal_diproses = now()
        WHERE id = v_pengajuan_id;

        -- Insert Mutasi
        INSERT INTO public.mutasi_saldo (
            nasabah_unit_id,
            jenis_mutasi,
            jumlah,
            saldo_akhir,
            referensi_tabel,
            referensi_id
        ) VALUES (
            v_pengajuan_rec.nasabah_unit_id,
            'debit_penarikan',
            v_pengajuan_rec.jumlah,
            v_saldo_saat_ini - v_pengajuan_rec.jumlah,
            'pengajuan_penarikan',
            v_pengajuan_id
        );

        -- Update Saldo
        UPDATE public.nasabah_unit
        SET saldo_saat_ini = saldo_saat_ini - v_pengajuan_rec.jumlah
        WHERE id = v_pengajuan_rec.nasabah_unit_id;
        
    ELSIF v_status_baru = 'ditolak' THEN
        -- Update pengajuan
        UPDATE public.pengajuan_penarikan
        SET status = 'ditolak', diproses_oleh = v_diproses_oleh, tanggal_diproses = now(), alasan_penolakan = v_alasan
        WHERE id = v_pengajuan_id;
    ELSE
        RAISE EXCEPTION 'Status tidak valid.';
    END IF;

    RETURN json_build_object(
        'success', true,
        'data', json_build_object('pengajuan_id', v_pengajuan_id, 'status', v_status_baru)
    );

EXCEPTION WHEN OTHERS THEN
    RETURN json_build_object('success', false, 'message', SQLERRM);
END;
$$;


-- ================= supabase\migrations\02_system_settings.sql =================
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

CREATE POLICY "Enable read access for all authenticated users on system_settings" 
ON public.system_settings FOR SELECT TO authenticated USING (true);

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


-- ================= supabase\migrations\03_auth_trigger.sql =================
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


-- ================= supabase\seed.sql =================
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

