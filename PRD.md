# PRD — Sistem Informasi Bank Sampah "Bala Aga Asri" Desa Belega (Supabase Edition)

**Versi:** 2.2 (Pembaruan Fitur Keamanan Password, Pengaturan Sistem Dinamis, Ekspor Multi-Format & Realtime Notifikasi)  
**Status:** Disetujui / Aktif  
**Stack:** React JS + Tailwind CSS · Supabase (PostgreSQL, Auth, Realtime, RPC)  
**Terkait:** `Database-Schema.md`, `Tech-Stack.md`, `Migration-Prompt.md`

---

## 1. Pendahuluan

### 1.1 Latar Belakang
Bank Sampah "Bala Aga Asri" memiliki 7 unit operasional yang tersebar di 6 banjar Desa Belega. Versi awal sistem ini dibangun menggunakan Google Apps Script (GAS) dan Google Sheets. Seiring dengan peningkatan volume data, kebutuhan integritas relasional (ACID), dan penghapusan batasan concurrency pada GAS (mengandalkan `LockService`), sistem telah dimigrasikan sepenuhnya ke backend **Supabase** (PostgreSQL, Supabase Auth, Row Level Security, dan RPC Functions) dengan antarmuka frontend modern berbasis **React JS** dan **Tailwind CSS**.

### 1.2 Tujuan Sistem
1. Menjamin performa tinggi dan eliminasi bottleneck concurrency data transaksi harian.
2. Memastikan integritas data keuangan dan stok sampah menggunakan Foreign Keys (FK), Constraints, dan transaksi atomik (ACID).
3. Menerapkan keamanan tingkat baris (Row Level Security / RLS) agar data operasional terlindungi secara native di level database.
4. Menerapkan tata kelola autentikasi yang aman dengan kebijakan kata sandi sementara (*Temporary Password / Must Change Password*) bagi operator dan petugas.
5. Memberikan pengalaman visual dan navigasi responsif kelas premium untuk desktop maupun perangkat mobile.

### 1.3 Ruang Lingkup
Sistem berbasis **web responsif** (React JS), dengan backend **Supabase**, mencakup:
- **Supabase Auth & Keamanan Akun**: Autentikasi role-based (`super_admin`, `operator`, `petugas`), proteksi password sementara, serta modal ganti password mandiri.
- **Supabase Database (PostgreSQL)**: Tabel relasional untuk 7 unit, nasabah, transaksi beli/jual, stok unit, mutasi saldo, pengajuan penarikan, dan pengaturan sistem.
- **Row Level Security (RLS)**: Kebijakan akses per role secara ketat di sisi database.
- **Prosedur Transaksi Atomik (PostgreSQL RPC)**: Eksekusi atomik untuk Transaksi Beli (update saldo + stok), Transaksi Jual (kurangi stok), dan Approval Penarikan Saldo.
- **Supabase Realtime**: Pembaruan badge notifikasi antrian approval secara instan tanpa reload halaman.
- **Manajemen Kategori & Jenis Sampah**: Pengelompokan jenis sampah (Organik, Anorganik, Residu) dan penetapan harga beli/jual berkala.
- **Multi-Unit Saldo**: Manajemen saldo mandiri per unit (`NasabahUnit`).
- **Laporan & Ekspor Data**: Rekap transaksi dan komparasi performa unit dengan ekspor ke format **PDF** dan **Excel (.xlsx)**.
- **Struk Digital**: Bukti transaksi beli yang dapat dicetak atau diunduh sebagai gambar (`html2canvas`).
- **Pengaturan Sistem Dinamis**: Kustomisasi nama sistem, tagline, logo, dan informasi desa tanpa perlu deploy ulang kode.

---

## 2. Pengguna & Hak Akses (Role)

Sistem menggunakan **3 role** yang terhubung langsung ke `auth.users` dan tabel `public.users`:

| Role | Cakupan Akses | Deskripsi Tanggung Jawab | RLS Policy (Ringkasan) |
|---|---|---|---|
| **super_admin** | Seluruh 7 unit | Mengelola seluruh sistem (user, unit, harga, nasabah, pengaturan sistem). | Hak akses penuh (`ALL`) di seluruh tabel database. |
| **petugas** | Unit tertentu | Input transaksi beli, registrasi nasabah di unitnya, ajukan penarikan saldo nasabah. | `SELECT`, `INSERT`, `UPDATE` hanya untuk data dengan `unit_id` miliknya. |
| **operator** | Seluruh 7 unit | Input transaksi jual ke pengepul, approve/reject penarikan saldo, monitoring stok dan perbandingan unit. | `SELECT` semua unit. `INSERT` transaksi jual. `UPDATE` status penarikan. |

---

## 3. Kebutuhan Fungsional (Functional Requirements)

### 3.1 Autentikasi & Keamanan Akun (Supabase Auth)
- **FR-1.1**: Login menggunakan email dan password via `supabase.auth.signInWithPassword()`.
- **FR-1.2**: Profil user tersinkronisasi otomatis dari `auth.users` ke `public.users` (`role`, `unit_id`, `must_change_password`).
- **FR-1.3**: Pengaturan session dikelola oleh `supabase-js` secara persisten dan reaktif terhadap perubahan status login.
- **FR-1.4: Akun Demo Cepat**: Penyediaan tombol auto-fill akun demo (Super Admin, Operator, dan Petugas Unit) pada halaman Login.
- **FR-1.5: Password Sementara & Wajib Ganti Password**:
  - Akun baru yang dibuat oleh admin default memiliki flag `must_change_password = true`.
  - Saat login, pengguna dengan status password sementara akan melihat **Security Alert Banner** di bagian atas dashboard serta opsi membuka modal ganti password.
  - Pengguna memasukkan kata sandi baru (minimal 6 karakter & konfirmasi kecocokan).
  - Sistem mengupdate kata sandi di Supabase Auth dan menonaktifkan status `must_change_password`.
- **FR-1.6: Menu Ganti Kata Sandi Mandiri**:
  - Semua pengguna dapat mengakses menu *"Ganti Kata Sandi"* kapan saja melalui **Dropdown Profil di TopBar** dan menu *"Lainnya"* di BottomNav Mobile.
- **FR-1.7: Monitoring Keamanan Password pada Master Pengguna**:
  - Super Admin dapat melihat status keamanan kata sandi masing-masing user (`Password Sementara` vs `Password Pribadi`).
  - Super Admin dapat mengaktifkan kembali flag `must_change_password` untuk mewajibkan pengguna memperbarui kata sandi saat login berikutnya.

### 3.2 Transaksi Atomik & Integritas Data (PostgreSQL RPC)
- **FR-2.1: Transaksi Beli Sampah**: Memanggil RPC `simpan_transaksi_beli`. Backend membuka transaksi database atomik (BEGIN-COMMIT):
  1. Insert ke `transaksi_beli` & `transaksi_beli_detail`.
  2. Increment `stok_sampah` pada unit terkait.
  3. Increment `nasabah_unit.saldo_saat_ini`.
  4. Insert catatan kredit ke `mutasi_saldo`.
- **FR-2.2: Transaksi Jual Sampah**: Memanggil RPC `simpan_transaksi_jual`. Melakukan validasi ketersediaan stok di level database. Jika stok mencukupi, data transaksi disimpan dan `stok_sampah` dikurangi.
- **FR-2.3: Pengajuan & Approval Penarikan Saldo**:
  - Petugas membuat pengajuan di `pengajuan_penarikan` (`status = 'menunggu_persetujuan'`).
  - Operator memproses via RPC `proses_penarikan` (Setujui / Tolak).
  - Jika disetujui, saldo `nasabah_unit` didebit dan tercatat di `mutasi_saldo` dalam satu transaksi ACID.

### 3.3 Laporan Kinerja, Komparasi Unit & Ekspor Multi-Format
- **FR-3.1: Filter Tanggal & Multi-Unit**: Filter fleksibel berdasarkan rentang tanggal dan unit kerja pada menu Laporan Transaksi Beli, Transaksi Jual, Mutasi Saldo, dan Perbandingan Unit.
- **FR-3.2: Ekspor Laporan PDF**: Client-side rendering dokumen PDF A4 (Portrait/Landscape) menggunakan `jspdf` dan `jspdf-autotable` yang mencantumkan kop desa, informasi filter periode, dan baris akumulasi Total.
- **FR-3.3: Ekspor Laporan Excel (.xlsx)**: Pengunduhan data tabular dalam format spreadsheet Excel resmi menggunakan library `xlsx`.

### 3.4 Manajemen Data Master & Status Nasabah
- **FR-4.1: Saldo Awal Nasabah**: Mendukung pengisian saldo awal saat pendaftaran nasabah baru, dicatat ke `nasabah_unit` dan tabel `mutasi_saldo` dengan tipe mutasi `'penyesuaian'`.
- **FR-4.2: Status Aktif / Nonaktif Nasabah & Data Master**: Setiap data (Nasabah, Pengguna, Unit, Kategori, Jenis, Pengepul) memiliki kontrol status aktif/nonaktif.
- **FR-4.3: Pengelompokan Sampah Lingkungan Hidup**: Kategori sampah diklasifikasikan ke dalam kelompok `'organik'`, `'anorganik'`, atau `'residu'`.

### 3.5 Pengaturan Sistem Dinamis (`system_settings`)
- **FR-5.1**: Super Admin dapat mengelola identitas aplikasi melalui menu `/pengaturan`:
  - Nama Sistem dan Tagline.
  - Upload dan manajemen Logo Sistem (otomatis di-resize dan disimpan).
  - Data Wilayah Desa, Kecamatan, Kabupaten, Alamat Lengkap, dan Kontak Resmi (digunakan otomatis pada kop struk dan laporan).

### 3.6 Dialog Konfirmasi & UI/UX Interaktif
- **FR-6.1: SweetAlert2 Confirmation**: Seluruh aksi destruktif (hapus, nonaktifkan, tolak pengajuan, reset password flag) mewajibkan konfirmasi modal kustom bertema harmonis.
- **FR-6.2: Realtime Notifikasi Badge**: Operator menerima update lencana jumlah pengajuan penarikan tertunda secara instan pada TopBar dan Sidebar via Supabase Realtime Channels.
- **FR-6.3: Struk Transaksi Digital**: Cetak struk pembelian langsung ke printer thermal/kertas dan opsi unduh gambar bukti transaksi (`html2canvas`).
- **FR-6.4: Navigasi Mobile Responsif**: Tampilan mobile dilengkapi Bottom Navigation Bar dengan menu drawer tambahan untuk kenyamanan operasional di lapangan.

---

## 4. Arsitektur Database & Relasi Utama

1. **`system_settings`**: Konfigurasi global nama sistem, logo, dan identitas desa.
2. **`units`**: Master 7 unit bank sampah banjar.
3. **`users`**: Ekstensi pengguna Supabase Auth (`role`, `unit_id`, `must_change_password`, `password_changed_at`).
4. **`nasabah` & `nasabah_unit`**: Relasi multi-unit nasabah dengan saldo independen per unit.
5. **`kategori_sampah` & `jenis_sampah`**: Master klasifikasi sampah beserta kelompok LH.
6. **`harga_beli` & `harga_jual`**: Riwayat harga satuan per jenis sampah.
7. **`pengepul`**: Master mitra pembeli sampah hasil daur ulang/pemilahan.
8. **`transaksi_beli` & `transaksi_beli_detail`**: Transaksi penerimaan sampah dari nasabah.
9. **`transaksi_jual` & `transaksi_jual_detail`**: Transaksi penjualan sampah ke pihak pengepul.
10. **`stok_sampah`**: Rekapitulasi kuantitas stok sampah per unit dan jenis sampah.
11. **`pengajuan_penarikan`**: Alur verifikasi penarikan saldo tunai/transfer nasabah.
12. **`mutasi_saldo`**: Log pencatatan audit perubahan saldo nasabah (kredit, debit, penyesuaian).

---

## 5. Status Rilis & Pemeliharaan

Sistem saat ini berada pada status **Production Ready (v2.2)** dengan seluruh komponen backend Supabase, RLS Policy, RPC Functions, dan Frontend UI telah terintegrasi secara penuh.
