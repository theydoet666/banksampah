# Panduan Prompt Migrasi (GAS ke Supabase) — Antigravity Edition

Dokumen ini berisi urutan **prompt terstruktur** yang dapat Anda berikan kepada agen AI (Antigravity/Gemini) untuk mengeksekusi migrasi dari codebase Google Apps Script (GAS) ke Supabase. Lakukan langkah demi langkah secara berurutan.

---

## Tahap 1: Inisialisasi & Setup Supabase

**Prompt 1.1: Pembuatan Skema Database & RLS**
> "Berdasarkan `Database-Schema.md` versi Supabase, buatkan saya skrip SQL lengkap (`init.sql`) yang berisi:
> 1. Pembuatan seluruh tabel (units, users, nasabah, nasabah_unit, kategori_sampah, jenis_sampah, harga_beli, harga_jual, pengepul, transaksi_beli, transaksi_beli_detail, transaksi_jual, transaksi_jual_detail, stok_sampah, mutasi_saldo, pengajuan_penarikan).
> 2. Semua relasi Foreign Key (FK) dan Constraints.
> 3. Helper functions PostgreSQL untuk mengambil `role` dan `unit_id` dari user yang login (berbasis JWT `auth.uid()`).
> 4. Definisi Row Level Security (RLS) Policies untuk semua tabel sesuai aturan di PRD (Petugas hanya unitnya, Operator semua unit tapi operasi tertentu, Super Admin all access).
> Simpan file ini di dalam folder `supabase/migrations/00_init_schema.sql`."

**Prompt 1.2: Pembuatan Stored Procedures (RPC)**
> "Buatkan skrip SQL untuk Stored Procedures (RPC) menggunakan PL/pgSQL yang menangani transaksi atomik (ACID):
> 1. `simpan_transaksi_beli(payload json)`: insert header, detail, update stok (increment), update saldo nasabah_unit (increment).
> 2. `simpan_transaksi_jual(payload json)`: validasi stok cukup, insert header, detail, update stok (decrement).
> 3. `proses_approval_penarikan(payload json)`: update status pengajuan, jika disetujui insert ke mutasi_saldo dan kurangi saldo nasabah_unit.
> 4. Kembalikan format JSON response `{ "success": true, "data": ... }`.
> Simpan file ini di `supabase/migrations/01_rpc_functions.sql`."

---

## Tahap 2: Setup Frontend & Integrasi Auth

**Prompt 2.1: Inisialisasi Supabase Client**
> "Di dalam folder `frontend`, ubah koneksi API backend yang sebelumnya menembak URL GAS.
> 1. Install `@supabase/supabase-js`.
> 2. Buat file `src/services/supabaseClient.js` menggunakan URL dan ANON KEY dari environment variables (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`).
> 3. Ganti mekanisme login di `src/pages/auth/Login.jsx` agar menggunakan `supabase.auth.signInWithPassword()`.
> 4. Pastikan Context Auth (`src/context/AuthContext.jsx`) menggunakan listener `supabase.auth.onAuthStateChange` dan mengambil data `role` + `unit_id` dari tabel `public.users`."

---

## Tahap 3: Migrasi Modul-Modul Frontend (API Replacement)

Gunakan pola ini untuk setiap modul secara bergantian. AI diminta untuk mengedit hook/service frontend untuk menggunakan Supabase.

**Prompt 3.1: Modul Master Data (Unit, Kategori, Harga)**
> "Migrasikan akses data untuk modul Unit, Kategori, Jenis Sampah, dan Harga Beli/Jual.
> Edit file API terkait atau hooks (mis. `useUnits.js`, `useKategori.js`, `useHarga.js`) untuk mengambil data menggunakan query Supabase `supabase.from('nama_tabel').select('*')`. Hapus semua sisa-sisa pemanggilan URL Apps Script untuk modul ini."

**Prompt 3.2: Modul Nasabah**
> "Migrasikan akses data untuk modul Nasabah dan NasabahUnit.
> Sesuaikan API agar pendaftaran nasabah baru menggunakan Supabase (insert ke tabel `nasabah` dan `nasabah_unit`). Terapkan logika multi-unit: jika nasabah existing dicari via no_hp, cukup insert ke `nasabah_unit`. Pastikan state loading dan error handling ditangani dengan baik."

**Prompt 3.3: Modul Transaksi Beli (Petugas)**
> "Ubah logika penyimpanan Transaksi Beli di Frontend. Alih-alih memanggil POST ke GAS, gunakan metode `supabase.rpc('simpan_transaksi_beli', { payload: {...} })`.
> Sesuaikan struktur payload JSON yang dikirim agar cocok dengan parameter yang diharapkan oleh fungsi PL/pgSQL yang sudah kita buat sebelumnya."

**Prompt 3.4: Modul Transaksi Jual (Operator) & Penarikan**
> "Migrasikan modul Transaksi Jual dan Pengajuan Penarikan.
> 1. Untuk simpan transaksi jual, gunakan RPC `simpan_transaksi_jual`.
> 2. Untuk pengajuan penarikan baru oleh Petugas, gunakan `supabase.from('pengajuan_penarikan').insert(...)`.
> 3. Untuk approval oleh Operator, gunakan RPC `proses_approval_penarikan`.
> Pastikan UI badge notifikasi approval di Operator diperbarui."

---

## Tahap 4: Finalisasi & Testing

**Prompt 4.1: Pelaporan & Realtime (Opsional)**
> "Perbarui modul Laporan agar query agregasi (seperti laporan saldo, mutasi, laporan volume lingkungan hidup) di-handle melalui view di PostgreSQL atau query relasional `supabase.from(...)` dengan `.select()`.
> (Opsional) Tambahkan implementasi `supabase.channel` di dashboard Operator agar badge jumlah pengajuan penarikan bisa ter-update secara real-time tanpa direfresh."
