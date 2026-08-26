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
