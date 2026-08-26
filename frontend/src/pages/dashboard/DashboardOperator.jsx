import { useState, useEffect } from 'react';
import { supabase } from '../../services/supabaseClient.js';
import { formatCurrency, formatNumber } from '../../utils/helpers.js';

export default function DashboardOperator() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [pengajuanMenunggu, setPengajuanMenunggu] = useState(0);

  useEffect(function () { fetchDashboard(); }, []);

  // Realtime subscription for Pengajuan Penarikan
  useEffect(() => {
    const channel = supabase.channel('dashboard-operator')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'pengajuan_penarikan' }, () => {
        // Just re-fetch the count instead of manual calculation for simplicity
        supabase.from('pengajuan_penarikan').select('id', { count: 'exact' }).eq('status', 'menunggu_persetujuan')
          .then(res => {
            if (res.count !== null) setPengajuanMenunggu(res.count);
          });
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  async function fetchDashboard() {
    try {
      const [tjRes, stokRes, pRes] = await Promise.all([
        supabase.from('transaksi_jual').select('*, pengepul(nama_pengepul), units(nama_unit)').order('tanggal_transaksi', { ascending: false }).limit(5),
        supabase.from('stok_sampah').select('unit_id, units(nama_unit), berat_tersedia'),
        supabase.from('pengajuan_penarikan').select('id', { count: 'exact', head: true }).eq('status', 'menunggu_persetujuan')
      ]);

      const ringkasanUnit = {};
      (stokRes.data || []).forEach(s => {
        if (!ringkasanUnit[s.unit_id]) {
          ringkasanUnit[s.unit_id] = { unit_id: s.unit_id, nama_unit: s.units?.nama_unit, total_berat_beli: 0 };
        }
        ringkasanUnit[s.unit_id].total_berat_beli += Number(s.berat_tersedia || 0);
      });

      setData({
        transaksi_jual_terbaru: (tjRes.data || []).map(d => ({
          ...d, nama_pengepul: d.pengepul?.nama_pengepul, nama_unit: d.units?.nama_unit, status: 'selesai'
        })),
        ringkasan_unit: Object.values(ringkasanUnit).sort((a,b) => b.total_berat_beli - a.total_berat_beli)
      });
      setPengajuanMenunggu(pRes.count || 0);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin w-8 h-8 border-2 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  var d = data || {};
  var jualTerbaru = d.transaksi_jual_terbaru || [];
  var ringkasanUnit = d.ringkasan_unit || [];

  return (
    <div className="space-y-8">
      <div>
        <h2 className="font-headline text-headline-lg text-on-surface">Dashboard Operator/Manager</h2>
        <p className="font-body-md text-body-md text-on-surface-variant mt-1">Ringkasan operasional lintas 7 unit</p>
      </div>

      <div className="bg-surface-container-lowest rounded-xl border border-outline-variant p-6 flex flex-col md:flex-row items-center justify-between gap-6 relative overflow-hidden shadow-[0_4px_24px_rgba(0,0,0,0.04)] border-l-4 border-l-warning">
        <div className="absolute -right-8 -top-8 w-40 h-40 bg-warning/5 rounded-full blur-2xl" />
        <div className="flex items-center gap-6 z-10 w-full md:w-auto">
          <div className="w-20 h-20 bg-warning/10 rounded-full flex items-center justify-center border-4 border-warning/10 flex-shrink-0">
            <span className="font-headline text-display-currency text-warning">{pengajuanMenunggu}</span>
          </div>
          <div>
            <h2 className="font-headline text-headline-lg text-on-surface mb-1">Pengajuan Menunggu Persetujuan</h2>
            <p className="font-body-md text-body-md text-on-surface-variant">Segera tinjau penarikan saldo yang menunggu validasi dari seluruh unit.</p>
          </div>
        </div>
        <a href="/penarikan/approval" className="flex items-center justify-center gap-2 bg-primary-container text-on-primary px-6 py-3 rounded-xl font-label-sm text-label-sm hover:bg-primary transition-colors whitespace-nowrap z-10 shadow-sm w-full md:w-auto text-center">
          Lihat Antrian
          <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
        </a>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Transaksi Jual Terbaru */}
        <div className="bg-surface-container-lowest rounded-xl border border-outline-variant overflow-hidden">
          <div className="p-6 border-b border-outline-variant flex justify-between items-center">
            <h3 className="font-headline text-headline-md text-on-surface">Transaksi Jual Terbaru</h3>
            <a href="/transaksi-jual" className="text-label-sm font-label-sm text-primary hover:underline">Lihat Semua</a>
          </div>
          <div className="divide-y divide-outline-variant/50">
            {jualTerbaru.length === 0 && (
              <div className="p-8 text-center text-on-surface-variant">Belum ada transaksi jual.</div>
            )}
            {jualTerbaru.map(function (item, i) {
              return (
                <div key={item.id || i} className="flex items-center justify-between p-5 hover:bg-surface transition-colors">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-full bg-orange-50 text-secondary flex items-center justify-center flex-shrink-0">
                      <span className="material-symbols-outlined text-[20px]">sell</span>
                    </div>
                    <div>
                      <p className="font-body-md font-semibold text-on-surface">{item.nama_pengepul}</p>
                      <div className="flex items-center gap-2 text-label-sm text-on-surface-variant mt-0.5">
                        <span>{new Date(item.tanggal_transaksi).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                        <span className="w-1 h-1 rounded-full bg-outline" />
                        <span className="px-2 py-0.5 bg-surface-container-high rounded text-on-surface text-[10px] font-semibold">{item.nama_unit}</span>
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-body-md font-semibold text-primary">{formatCurrency(item.total_nilai)}</p>
                    <span className="inline-flex items-center gap-1 text-label-sm mt-0.5 text-success">
                      <span className="material-symbols-outlined text-[12px]">check_circle</span>
                      {item.status === 'selesai' ? 'Selesai' : item.status}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Perbandingan Stok */}
        <div className="bg-surface-container-lowest rounded-xl border border-outline-variant p-6">
          <div className="flex justify-between items-center mb-6">
            <h3 className="font-headline text-headline-md text-on-surface">Perbandingan Stok Antar Unit</h3>
            <span className="text-label-sm text-on-surface-variant bg-surface-container-low px-2 py-1 rounded">Total (Kg)</span>
          </div>
          <div className="space-y-4">
            {ringkasanUnit.length === 0 && (
              <div className="text-center text-on-surface-variant py-4">Belum ada data stok.</div>
            )}
            {ringkasanUnit.map(function (unit, idx) {
              var maxStok = ringkasanUnit.length > 0 ? ringkasanUnit[0].total_berat_beli : 1;
              var stok = Math.round(unit.total_berat_beli || 0);
              var width = maxStok > 0 ? Math.min((stok / maxStok) * 100, 100) : 0;
              var opacity = 1 - (idx * 0.1);
              return (
                <div key={unit.unit_id} className="flex items-center gap-4">
                  <div className="w-32 text-right text-label-sm text-on-surface truncate">{unit.nama_unit}</div>
                  <div className="flex-1 h-6 bg-surface-container-low rounded-full overflow-hidden">
                    <div
                      className="h-full bg-primary-container rounded-full"
                      style={{ width: width + '%', opacity: Math.max(opacity, 0.4) }}
                    />
                  </div>
                  <div className="w-20 text-left text-label-sm font-semibold text-on-surface-variant flex-shrink-0">
                    {formatNumber(stok)} kg
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
