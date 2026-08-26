# Tech-Stack.md — Arsitektur Teknologi (Supabase Edition)

**Stack ditetapkan:** React JS + Tailwind CSS (frontend) · Supabase (PostgreSQL, Auth, Edge Functions)

---

## 1. Arsitektur Umum

```
┌───────────────────────┐   Supabase Client / HTTP  ┌──────────────────────────┐
│  React JS + Tailwind    │ ────────────────────────► │  Supabase API (PostgREST)│
│  (SPA, hosting terpisah │ ◄──────────────────────── │  + Realtime Websockets   │
│  mis. Vercel/Netlify)   │       JSON response       └───────────┬──────────────┘
└───────────────────────┘                                         │
           │ HTTP (untuk logika kompleks)                         ▼
           │                                        ┌──────────────────────────┐
           └───────────────────────────────────────►│ PostgreSQL Database      │
             Supabase Edge Functions / RPC          │ (Data + RLS Policies)    │
             (Beli, Jual, Approval Penarikan)       └──────────────────────────┘
```

- **Frontend (React + Tailwind)** berinteraksi langsung dengan database Supabase menggunakan `supabase-js`.
- **Supabase API (PostgREST)** secara otomatis menyediakan REST API instan untuk semua tabel, dilindungi oleh Row Level Security (RLS).
- **Edge Functions / RPC PostgreSQL** menangani transaksi majemuk (menulis ke lebih dari satu tabel secara atomik, mis. update stok dan saldo sekaligus).
- **Database (PostgreSQL)** menggantikan Google Sheets. Jauh lebih andal, strict typed, dan mematuhi aturan ACID.

---

## 2. Detail Frontend

| Aspek | Pilihan | Catatan |
|---|---|---|
| Framework | **React JS** (Vite) | |
| Styling | **Tailwind CSS** | |
| Backend Client | `@supabase/supabase-js` | Menggantikan API calls (fetch) manual ke Google Apps Script |
| State Management | React Context / Zustand | |
| Notifikasi Live | Supabase Realtime | Opsional: Untuk notifikasi badge approval tanpa polling |

---

## 3. Detail Backend (Supabase)

Lapisan backend bukan lagi Apps Script, melainkan kombinasi layanan Supabase:

### 3.1 Supabase Auth
- Pendaftaran user `petugas` dan `operator` dilakukan oleh `super_admin` menggunakan Supabase Admin API atau Edge Function untuk bypass registrasi email biasa.
- Profile pengguna (role, unit_id) disimpan di tabel `public.users` dengan referensi FK ke `auth.users(id)`.

### 3.2 Row Level Security (RLS)
Sistem otorisasi berada di tingkat database:
- `petugas` tidak dapat membaca / memanipulasi data yang bukan milik unitnya secara native karena di-block oleh PostgreSQL.

### 3.3 Edge Functions / PostgreSQL RPC (Remote Procedure Call)
Untuk menghindari *race conditions* dan menjaga konsistensi, proses multi-tabel tidak dilakukan di sisi client, melainkan di server:

1. **RPC `simpan_transaksi_beli(payload)`**:
   - BEGIN
   - INSERT `transaksi_beli`
   - INSERT `transaksi_beli_detail`
   - UPDATE `stok_sampah` (increment)
   - UPDATE `nasabah_unit` (increment saldo)
   - COMMIT
2. **RPC `proses_penarikan(payload)`**:
   - BEGIN
   - UPDATE `pengajuan_penarikan` (status = disetujui)
   - INSERT `mutasi_saldo`
   - UPDATE `nasabah_unit` (decrement saldo)
   - COMMIT
3. **RPC `simpan_transaksi_jual(payload)`**:
   - Mirip dengan beli, namun stok di-decrement dan ada pengecekan ketersediaan stok (`berat_tersedia >= berat_dijual`).

(RPC menggunakan PL/pgSQL dinilai lebih cepat dan atomik dibandingkan Edge Functions berbasis Deno untuk kasus CRUD sederhana, namun Edge Functions bisa digunakan jika diperlukan pemrosesan kompleks/third-party).

---

## 4. Keuntungan Migrasi

- **Performa**: Tidak ada batasan load per 30 detik seperti Apps Script / LockService.
- **Skalabilitas**: PostgreSQL menangani jutaan baris tanpa perlambatan signifikan.
- **Keamanan Native**: RLS mencegah eksploitasi data lintas unit meskipun request API dimanipulasi.
- **Relasi (Foreign Key)**: Data tidak mungkin corrupt akibat referensi ID yang hilang.
