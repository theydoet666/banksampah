import { useState, useEffect } from 'react';
import { supabase } from '../../services/supabaseClient.js';
import { formatCurrency, formatNumber } from '../../utils/helpers.js';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

export default function DashboardSuperAdmin() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(function () { fetchDashboard(); }, []);

  async function fetchDashboard() {
    try {
      const [uRes, nRes, tbRes, tjRes, sRes] = await Promise.all([
        supabase.from('units').select('id, nama_unit'),
        supabase.from('nasabah_unit').select('unit_id, saldo_saat_ini'),
        supabase.from('transaksi_beli').select('unit_id'),
        supabase.from('transaksi_jual').select('unit_id'),
        supabase.from('stok_sampah').select('unit_id, berat_tersedia')
      ]);

      const unitMap = {};
      (uRes.data || []).forEach(u => {
        unitMap[u.id] = { unit_id: u.id, nama_unit: u.nama_unit, nasabah: 0, saldo: 0, transaksi: 0, stok: 0 };
      });

      (nRes.data || []).forEach(n => {
        if (unitMap[n.unit_id]) {
          unitMap[n.unit_id].nasabah += 1;
          unitMap[n.unit_id].saldo += Number(n.saldo_saat_ini || 0);
        }
      });
      (tbRes.data || []).forEach(tb => {
        if (unitMap[tb.unit_id]) unitMap[tb.unit_id].transaksi += 1;
      });
      (tjRes.data || []).forEach(tj => {
        if (unitMap[tj.unit_id]) unitMap[tj.unit_id].transaksi += 1;
      });
      (sRes.data || []).forEach(s => {
        if (unitMap[s.unit_id]) unitMap[s.unit_id].stok += Number(s.berat_tersedia || 0);
      });

      const ringkasanUnit = Object.values(unitMap);

      setData({
        total_nasabah: nRes.data?.length || 0,
        total_transaksi: (tbRes.data?.length || 0) + (tjRes.data?.length || 0),
        total_stok: ringkasanUnit.reduce((a, b) => a + b.stok, 0),
        total_saldo: ringkasanUnit.reduce((a, b) => a + b.saldo, 0),
        ringkasan_unit: ringkasanUnit
      });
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
  var ringkasanUnit = d.ringkasan_unit || [];

  return (
    <div className="space-y-8">
      <div>
        <h2 className="font-headline text-headline-lg text-on-surface">Dashboard Super Admin</h2>
        <p className="font-body-md text-body-md text-on-surface-variant mt-1">Ringkasan seluruh 7 unit Bank Sampah Bala Aga Asri</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { icon: 'groups', label: 'Total Nasabah', value: formatNumber(d.total_nasabah || 0), color: 'primary' },
          { icon: 'receipt_long', label: 'Total Transaksi', value: formatNumber(d.total_transaksi || 0), color: 'secondary' },
          { icon: 'inventory_2', label: 'Total Stok', value: formatNumber(d.total_stok || 0) + ' kg', color: 'warning' },
          { icon: 'account_balance_wallet', label: 'Total Saldo Nasabah', value: formatCurrency(d.total_saldo || 0), color: 'accent' },
        ].map(function (card, i) {
          return (
            <div key={i} className="bg-surface-container-lowest rounded-xl p-5 border border-outline-variant">
              <div className={'w-10 h-10 rounded-full flex items-center justify-center mb-3 ' + (
                card.color === 'primary' ? 'bg-primary-light text-primary' :
                card.color === 'secondary' ? 'bg-orange-50 text-secondary' :
                card.color === 'warning' ? 'bg-warning/10 text-warning' :
                'bg-[#D9A441]/10 text-[#D9A441]'
              )}>
                <span className="material-symbols-outlined text-[20px]">{card.icon}</span>
              </div>
              <p className="font-label-sm text-label-sm text-on-surface-variant">{card.label}</p>
              <p className="font-headline text-headline-md text-on-surface mt-1">{card.value}</p>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <div className="bg-surface-container-lowest rounded-xl p-6 border border-outline-variant">
          <h3 className="font-headline text-headline-md text-on-surface mb-6">Stok Sampah per Unit</h3>
          <ResponsiveContainer width="100%" height={320}>
            <BarChart data={ringkasanUnit} layout="vertical" margin={{ left: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" horizontal={false} />
              <XAxis type="number" tick={{ fontSize: 12, fill: '#6b7280' }} />
              <YAxis dataKey="nama_unit" type="category" tick={{ fontSize: 12, fill: '#374151' }} width={120} />
              <Tooltip formatter={function (v) { return [v + ' kg', 'Stok']; }} contentStyle={{ borderRadius: '8px', border: '1px solid #e5e7eb', boxShadow: '0 4px 12px rgba(0,0,0,0.05)' }} />
              <Bar dataKey="stok" fill="#1f7a4d" radius={[0, 4, 4, 0]} barSize={22} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-surface-container-lowest rounded-xl p-6 border border-outline-variant">
          <h3 className="font-headline text-headline-md text-on-surface mb-6">Saldo per Unit</h3>
          <ResponsiveContainer width="100%" height={320}>
            <BarChart data={ringkasanUnit} layout="vertical" margin={{ left: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" horizontal={false} />
              <XAxis type="number" tick={{ fontSize: 12, fill: '#6b7280' }} tickFormatter={function (v) { return (v / 1000000).toFixed(1) + 'M'; }} />
              <YAxis dataKey="nama_unit" type="category" tick={{ fontSize: 12, fill: '#374151' }} width={120} />
              <Tooltip formatter={function (v) { return [formatCurrency(v), 'Saldo']; }} contentStyle={{ borderRadius: '8px', border: '1px solid #e5e7eb', boxShadow: '0 4px 12px rgba(0,0,0,0.05)' }} />
              <Bar dataKey="saldo" fill="#D9A441" radius={[0, 4, 4, 0]} barSize={22} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="bg-surface-container-lowest rounded-xl border border-outline-variant overflow-hidden">
        <div className="p-6 border-b border-outline-variant">
          <h3 className="font-headline text-headline-md text-on-surface">Ringkasan per Unit</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-surface-container-low border-b border-outline-variant">
                <th className="py-3 px-4 text-label-sm font-label-sm text-on-surface-variant">Unit</th>
                <th className="py-3 px-4 text-label-sm font-label-sm text-on-surface-variant text-right">Nasabah</th>
                <th className="py-3 px-4 text-label-sm font-label-sm text-on-surface-variant text-right">Transaksi</th>
                <th className="py-3 px-4 text-label-sm font-label-sm text-on-surface-variant text-right">Stok</th>
                <th className="py-3 px-4 text-label-sm font-label-sm text-on-surface-variant text-right">Saldo</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/50">
              {ringkasanUnit.map(function (u) {
                return (
                  <tr key={u.unit_id} className="hover:bg-surface-container-lowest transition-colors">
                    <td className="py-3 px-4 text-body-md font-semibold text-on-surface">{u.nama_unit}</td>
                    <td className="py-3 px-4 text-body-md text-on-surface-variant text-right">{u.nasabah}</td>
                    <td className="py-3 px-4 text-body-md text-on-surface-variant text-right">{u.transaksi}</td>
                    <td className="py-3 px-4 text-body-md text-on-surface-variant text-right">{formatNumber(u.stok)} kg</td>
                    <td className="py-3 px-4 text-body-md font-semibold text-primary text-right">{formatCurrency(u.saldo)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
