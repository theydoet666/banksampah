# Database Schema & RLS — Supabase (PostgreSQL)
## Sistem Informasi Bank Sampah "Bala Aga Asri"

Struktur ini merepresentasikan migrasi dari Google Sheets ke PostgreSQL di Supabase.

---

## 1. Tabel Utama (Public Schema)

### 1.1 `units`
| Kolom | Tipe | Constraints |
|---|---|---|
| `id` | `uuid` | PK, default `uuid_generate_v4()` |
| `nama_unit` | `text` | NOT NULL |
| `banjar` | `text` | NOT NULL |
| `alamat` | `text` | |
| `penanggung_jawab`| `text` | |
| `kontak` | `text` | |
| `status` | `text` | default `'aktif'` |
| `created_at` | `timestamptz` | default `now()` |
| `updated_at` | `timestamptz` | default `now()` |

### 1.2 `users` (Tabel Ekstensi dari `auth.users`)
| Kolom | Tipe | Constraints |
|---|---|---|
| `id` | `uuid` | PK, FK ke `auth.users(id)` ON DELETE CASCADE |
| `nama` | `text` | NOT NULL |
| `role` | `text` | CHECK (`role` IN ('super_admin', 'petugas', 'operator')) |
| `unit_id` | `uuid` | FK ke `units(id)` (hanya untuk `petugas`) |
| `no_hp` | `text` | |
| `status` | `text` | default `'aktif'` |
| `created_at` | `timestamptz` | default `now()` |

### 1.3 `nasabah`
| Kolom | Tipe | Constraints |
|---|---|---|
| `id` | `uuid` | PK, default `uuid_generate_v4()` |
| `nama` | `text` | NOT NULL |
| `alamat` | `text` | |
| `no_hp` | `text` | |
| `nik` | `text` | |
| `tanggal_daftar_pertama`| `date` | default `CURRENT_DATE` |
| `status` | `text` | default `'aktif'` |
| `created_at` | `timestamptz` | default `now()` |

### 1.4 `nasabah_unit` (Multi-unit Saldo)
| Kolom | Tipe | Constraints |
|---|---|---|
| `id` | `uuid` | PK, default `uuid_generate_v4()` |
| `nasabah_id` | `uuid` | FK ke `nasabah(id)` |
| `unit_id` | `uuid` | FK ke `units(id)` |
| `kode_nasabah_unit`| `text` | UNIQUE |
| `saldo_saat_ini` | `numeric` | default 0, CHECK (`saldo_saat_ini` >= 0) |
| `tanggal_daftar` | `date` | default `CURRENT_DATE` |
| `status` | `text` | default `'aktif'` |
| `created_at` | `timestamptz` | default `now()` |

*UNIQUE (`nasabah_id`, `unit_id`)*

### 1.5 `kategori_sampah`
| Kolom | Tipe | Constraints |
|---|---|---|
| `id` | `uuid` | PK, default `uuid_generate_v4()` |
| `nama_kategori` | `text` | NOT NULL |
| `deskripsi` | `text` | |
| `kelompok_lh` | `text` | CHECK (`kelompok_lh` IN ('organik', 'anorganik', 'residu')) |
| `status` | `text` | default `'aktif'` |

### 1.6 `jenis_sampah`
| Kolom | Tipe | Constraints |
|---|---|---|
| `id` | `uuid` | PK, default `uuid_generate_v4()` |
| `kategori_id` | `uuid` | FK ke `kategori_sampah(id)` |
| `nama_jenis` | `text` | NOT NULL |
| `satuan` | `text` | default `'kg'` |
| `status` | `text` | default `'aktif'` |

### 1.7 `harga_beli` & `harga_jual` (Tabel Global)
*Tabel `harga_beli`*
| Kolom | Tipe | Constraints |
|---|---|---|
| `id` | `uuid` | PK, default `uuid_generate_v4()` |
| `jenis_sampah_id` | `uuid` | FK ke `jenis_sampah(id)` |
| `harga_satuan` | `numeric` | NOT NULL |
| `tanggal_berlaku` | `date` | NOT NULL default `CURRENT_DATE` |
| `dibuat_oleh` | `uuid` | FK ke `users(id)` |
| `created_at` | `timestamptz` | default `now()` |

*(Tabel `harga_jual` strukturnya sama)*

### 1.8 `pengepul`
| Kolom | Tipe | Constraints |
|---|---|---|
| `id` | `uuid` | PK, default `uuid_generate_v4()` |
| `nama_pengepul` | `text` | NOT NULL |
| `alamat` | `text` | |
| `kontak` | `text` | |
| `catatan` | `text` | |
| `status` | `text` | default `'aktif'` |

### 1.9 Transaksi Beli & Jual
*`transaksi_beli`*
| Kolom | Tipe | Constraints |
|---|---|---|
| `id` | `uuid` | PK, default `uuid_generate_v4()` |
| `kode_transaksi` | `text` | UNIQUE NOT NULL |
| `nasabah_unit_id` | `uuid` | FK ke `nasabah_unit(id)` |
| `unit_id` | `uuid` | FK ke `units(id)` |
| `petugas_id` | `uuid` | FK ke `users(id)` |
| `tanggal_transaksi`| `timestamptz` | default `now()` |
| `total_berat` | `numeric` | default 0 |
| `total_nilai` | `numeric` | default 0 |
| `status` | `text` | default `'selesai'` |
| `catatan` | `text` | |

*`transaksi_beli_detail`*
(`id`, `transaksi_beli_id`, `jenis_sampah_id`, `berat_kg`, `harga_satuan`, `subtotal`)

*(Struktur sama untuk `transaksi_jual` dan `transaksi_jual_detail`, dengan relasi ke `pengepul` dan operator)*

### 1.10 `stok_sampah`
| Kolom | Tipe | Constraints |
|---|---|---|
| `id` | `uuid` | PK, default `uuid_generate_v4()` |
| `unit_id` | `uuid` | FK ke `units(id)` |
| `jenis_sampah_id` | `uuid` | FK ke `jenis_sampah(id)` |
| `berat_tersedia` | `numeric` | default 0, CHECK (`berat_tersedia` >= 0) |
| `updated_at` | `timestamptz` | default `now()` |

*UNIQUE (`unit_id`, `jenis_sampah_id`)*

### 1.11 `mutasi_saldo`
| Kolom | Tipe | Constraints |
|---|---|---|
| `id` | `uuid` | PK, default `uuid_generate_v4()` |
| `nasabah_unit_id` | `uuid` | FK ke `nasabah_unit(id)` |
| `jenis_mutasi` | `text` | CHECK (`jenis_mutasi` IN ('kredit_setoran', 'debit_penarikan', 'penyesuaian')) |
| `jumlah` | `numeric` | NOT NULL |
| `saldo_akhir` | `numeric` | NOT NULL |
| `referensi_tabel` | `text` | |
| `referensi_id` | `uuid` | |
| `tanggal` | `timestamptz` | default `now()` |

### 1.12 `pengajuan_penarikan`
| Kolom | Tipe | Constraints |
|---|---|---|
| `id` | `uuid` | PK, default `uuid_generate_v4()` |
| `kode_pengajuan` | `text` | UNIQUE NOT NULL |
| `nasabah_unit_id` | `uuid` | FK ke `nasabah_unit(id)` |
| `unit_id` | `uuid` | FK ke `units(id)` |
| `diajukan_oleh` | `uuid` | FK ke `users(id)` |
| `jumlah` | `numeric` | NOT NULL |
| `metode` | `text` | CHECK (`metode` IN ('tunai', 'transfer')) |
| `tanggal_pengajuan`| `timestamptz` | default `now()` |
| `status` | `text` | default `'menunggu_persetujuan'` |
| `diproses_oleh` | `uuid` | FK ke `users(id)` |
| `tanggal_diproses` | `timestamptz` | |
| `alasan_penolakan` | `text` | |

---

## 2. Row Level Security (RLS) Policies

Fitur kunci Supabase untuk isolasi data:

- **Helper Function**: Buat fungsi `get_user_role()` dan `get_user_unit()` yang membaca dari tabel `users` berdasarkan `auth.uid()`.
- **`units`, `kategori_sampah`, `jenis_sampah`, `harga_beli`, `harga_jual`, `pengepul`**:
  - `SELECT`: `TRUE` (Semua user log-in bisa baca)
  - `INSERT/UPDATE/DELETE`: Hanya jika `get_user_role() = 'super_admin'`
- **`nasabah`, `nasabah_unit`, `transaksi_beli`, `stok_sampah`, `pengajuan_penarikan`**:
  - `Petugas`: Bisa melakukan `SELECT`, `INSERT`, `UPDATE` asalkan kolom `unit_id` sama dengan `get_user_unit()`.
  - `Operator/Super Admin`: `ALL` akses.
- **`transaksi_jual`**:
  - `Petugas`: `SELECT` data unitnya saja. `INSERT/UPDATE` dilarang.
  - `Operator/Super Admin`: `ALL` akses.

*(Detail SQL untuk RLS akan dibuat pada saat proses setup database migrasi)*
