# SIMBA ASRI — Bank Sampah Bala Aga Asri

Sistem Informasi & Manajemen Bank Sampah Desa Belega berbasis React, Tailwind CSS, dan Supabase.

---

## 🌟 Fitur Utama
- **Multi-Role User Access**:
  - **Super Admin**: Pengaturan sistem, manajemen pengguna, master unit, kategori & harga sampah, laporan komparatif.
  - **Operator / Manager**: Transaksi jual ke pengepul, approval pengajuan penarikan saldo, monitoring unit & laporan.
  - **Petugas Unit**: Input transaksi pembelian sampah nasabah unit, pendaftaran nasabah, dan pengajuan penarikan saldo.
- **Manajemen Nasabah & Unit**: Buku tabungan digital nasabah, riwayat mutasi debit/kredit, dan pelacakan unit operasional.
- **Transaksi Real-Time**:
  - Transaksi Beli & Jual Sampah dengan struk digital (Cetak & Bagikan WhatsApp langsung ke nomor nasabah).
  - Penghitungan margin dan komisi otomatis.
- **Pelaporan & Ekspor**:
  - Ekspor laporan ke PDF ber-kop resmi lengkap dengan logo instansi dan Excel (XLSX).
  - Laporan perbandingan performa antar unit.
- **Keamanan & Fleksibilitas**:
  - Row-Level Security (RLS) PostgreSQL di Supabase.
  - Pengaturan sistem dinamis (Logo, Nama Sistem, Tagline, dan Alamat).
  - Fitur Tambah Pengguna Baru langsung dari aplikasi.

---

## 🚀 Tech Stack
- **Frontend**: React 18, Vite, Tailwind CSS, Recharts, jsPDF + jsPDF-AutoTable, XLSX
- **Backend & Database**: Supabase (PostgreSQL, Row Level Security, RPC Functions, Auth)
- **Deployment**: Supabase + Vercel / Hostinger

---

## 🛠️ Panduan Instalasi Lokal

1. **Clone Repositori**:
   ```bash
   git clone https://github.com/theydoet666/banksampah.git
   cd banksampah/frontend
   ```

2. **Install Dependensi**:
   ```bash
   npm install
   ```

3. **Konfigurasi Environment**:
   Buat file `.env` di dalam folder `frontend/`:
   ```env
   VITE_SUPABASE_URL=https://your-project.supabase.co
   VITE_SUPABASE_ANON_KEY=your-anon-key
   ```

4. **Jalankan Aplikasi**:
   ```bash
   npm run dev
   ```

5. **Build Production**:
   ```bash
   npm run build
   ```

---

## 🗄️ Database Setup (Supabase)
Seluruh skema database dan fungsi RPC dapat ditemukan pada direktori `supabase/`:
- `supabase/setup_complete.sql` : Skrip setup lengkap.
- `supabase/migrations/` : Kumpulan berkas migrasi modular.
