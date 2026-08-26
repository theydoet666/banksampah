import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { supabase } from '../../services/supabaseClient.js';
import { formatCurrency } from '../../utils/helpers.js';

export default function DashboardPetugas() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(function () { fetchDashboard(); }, [user]);

  async function fetchDashboard() {
    if (!user || !user.unit_id) return;
    try {
      const today = new Date().toISOString().split('T')[0];
      
      const [tbRes, stokRes, snRes, pRes] = await Promise.all([
        supabase.from('transaksi_beli').select('total_nilai').eq('unit_id', user.unit_id).gte('tanggal_transaksi', today + 'T00:00:00Z'),
        supabase.from('stok_sampah').select('*, jenis_sampah(kategori_sampah(id, nama_kategori))').eq('unit_id', user.unit_id),
        supabase.from('nasabah_unit').select('saldo_saat_ini').eq('unit_id', user.unit_id),
        supabase.from('pengajuan_penarikan').select('status').eq('unit_id', user.unit_id)
      ]);

      const tbList = tbRes.data || [];
      const transaksi = {
        jumlah: tbList.length,
        total_nilai: tbList.reduce((sum, item) => sum + Number(item.total_nilai || 0), 0)
      };

      const snList = snRes.data || [];
      const total_saldo_nasabah = snList.reduce((sum, item) => sum + Number(item.saldo_saat_ini || 0), 0);

      const pList = pRes.data || [];
      const pengajuan = {
        menunggu: pList.filter(p => p.status === 'menunggu_persetujuan').length,
        disetujui: pList.filter(p => p.status === 'disetujui').length,
        ditolak: pList.filter(p => p.status === 'ditolak').length
      };

      const sList = stokRes.data || [];
      const katMap = {};
      sList.forEach(s => {
        const katId = s.jenis_sampah?.kategori_sampah?.id;
        const katName = s.jenis_sampah?.kategori_sampah?.nama_kategori;
        if (!katId) return;
        if (!katMap[katId]) katMap[katId] = { kategori_id: katId, nama_kategori: katName, total_berat: 0 };
        katMap[katId].total_berat += Number(s.berat_tersedia || 0);
      });
      const stok_per_kategori = Object.values(katMap);

      setData({
        transaksi_hari_ini: transaksi,
        total_saldo_nasabah,
        stok_per_kategori,
        pengajuan
      });
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }

  var d = data || {};
  var transaksi = d.transaksi_hari_ini || {};
  var pengajuan = d.pengajuan || {};
  var stokList  = d.stok_per_kategori || [];
  var stokLabels = { 'KTG-KERTAS': 'Kertas', 'KTG-PLASTIK': 'Plastik', 'KTG-LOGAM': 'Logam' };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin w-8 h-8 border-2 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
        <div>
          <h2 className="font-headline text-headline-lg text-on-surface">Selamat Datang, Petugas!</h2>
          <p className="font-body-md text-body-md text-on-surface-variant mt-1">
            Ringkasan aktivitas {user?.unit_name || 'unit Anda'} hari ini.
          </p>
        </div>
        <div className="font-label-sm text-label-sm text-on-surface-variant flex items-center gap-2">
          <span className="material-symbols-outlined text-[16px]">calendar_today</span>
          {new Date().toLocaleDateString('id-ID', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Transaksi Hari Ini */}
        <div className="bg-surface-container-lowest rounded-xl p-6 border border-outline-variant relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
            <span className="material-symbols-outlined text-[80px] text-primary">receipt_long</span>
          </div>
          <p className="font-label-sm text-label-sm text-on-surface-variant mb-2">Transaksi Hari Ini</p>
          <div className="flex items-baseline gap-1.5 mb-1">
            <span className="font-headline text-headline-lg text-primary">{transaksi.jumlah || 0}</span>
            <span className="font-body-md text-body-md text-on-surface-variant">Transaksi</span>
          </div>
          <div className="mt-5 pt-4 border-t border-outline-variant">
            <p className="font-label-sm text-label-sm text-on-surface-variant mb-1">Total Nilai</p>
            <p className="font-headline text-headline-md text-on-surface">{formatCurrency(transaksi.total_nilai || 0)}</p>
          </div>
        </div>

        {/* Saldo Total Nasabah Unit */}
        <div className="bg-surface-container-lowest rounded-xl p-6 border border-outline-variant border-t-4 border-t-[#D9A441] relative overflow-hidden md:col-span-2">
          <div className="absolute top-0 right-0 p-6 opacity-5">
            <span className="material-symbols-outlined text-[100px] text-[#D9A441]">account_balance_wallet</span>
          </div>
          <div className="flex justify-between items-start mb-4">
            <p className="font-label-sm text-label-sm text-on-surface-variant">Saldo Total Nasabah Unit</p>
            <span className="bg-surface-container px-2.5 py-1 rounded text-[10px] font-bold text-primary uppercase tracking-wide">
              {user?.unit_name || 'Unit'}
            </span>
          </div>
          <p className="font-headline text-display-currency text-[#D9A441]">{formatCurrency(d.total_saldo_nasabah || 0)}</p>
          <button
            onClick={() => navigate('/nasabah')}
            className="mt-5 bg-primary-light text-primary px-4 py-2 rounded-lg font-label-sm text-label-sm hover:bg-primary-light/70 transition-colors flex items-center gap-1.5"
          >
            <span>Lihat Detail Saldo</span>
            <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
          </button>
        </div>

        {/* Stok Sampah Saat Ini */}
        <div className="bg-surface-container-lowest rounded-xl p-6 border border-outline-variant md:col-span-2">
          <p className="font-label-sm text-label-sm text-on-surface-variant mb-5">Stok Sampah Saat Ini</p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {stokList.map(function (kat) {
              var label = stokLabels[kat.kategori_id] || kat.nama_kategori;
              var icon  = kat.kategori_id === 'KTG-KERTAS' ? 'description' :
                          kat.kategori_id === 'KTG-LOGAM'  ? 'hardware'   : 'recycling';
              return (
                <div key={kat.kategori_id} className="flex items-center gap-4 p-4 rounded-xl bg-surface-container-low border border-outline-variant/50">
                  <div className="w-11 h-11 rounded-full bg-primary-light flex items-center justify-center text-primary">
                    <span className="material-symbols-outlined">{icon}</span>
                  </div>
                  <div>
                    <p className="font-body-md text-body-md text-on-surface-variant">{label}</p>
                    <p className="font-headline text-headline-md text-on-surface">
                      {Math.round(kat.total_berat || 0)} <span className="text-sm font-normal text-on-surface-variant">kg</span>
                    </p>
                  </div>
                </div>
              );
            })}
            {stokList.length === 0 && (
              <div className="col-span-3 text-center text-on-surface-variant py-4">Belum ada data stok.</div>
            )}
          </div>
        </div>

        {/* Status Pengajuan */}
        <div className="bg-surface-container-lowest rounded-xl p-6 border border-outline-variant col-span-1">
          <p className="font-label-sm text-label-sm text-on-surface-variant mb-6">Status Pengajuan Penarikan Saya</p>
          <div className="space-y-4">
            <div className="flex justify-between items-center border-b border-outline-variant/50 pb-3">
              <div className="flex items-center gap-3">
                <span className="material-symbols-outlined text-warning text-[18px]">schedule</span>
                <span className="font-body-md text-body-md text-on-surface">Menunggu</span>
              </div>
              <span className="bg-warning/10 text-warning px-3 py-1 rounded-full font-label-sm text-label-sm font-bold">{pengajuan.menunggu || 0}</span>
            </div>
            <div className="flex justify-between items-center border-b border-outline-variant/50 pb-3">
              <div className="flex items-center gap-3">
                <span className="material-symbols-outlined text-success text-[18px]">check_circle</span>
                <span className="font-body-md text-body-md text-on-surface">Disetujui</span>
              </div>
              <span className="bg-success/10 text-success px-3 py-1 rounded-full font-label-sm text-label-sm font-bold">{pengajuan.disetujui || 0}</span>
            </div>
            <div className="flex justify-between items-center">
              <div className="flex items-center gap-3">
                <span className="material-symbols-outlined text-danger text-[18px]">cancel</span>
                <span className="font-body-md text-body-md text-on-surface">Ditolak</span>
              </div>
              <span className="bg-danger/10 text-danger px-3 py-1 rounded-full font-label-sm text-label-sm font-bold">{pengajuan.ditolak || 0}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
