import { useState, useEffect } from 'react';
import Card, { StatCard } from '../../components/ui/Card.jsx';
import Button from '../../components/ui/Button.jsx';
import Input from '../../components/ui/Input.jsx';
import Loading from '../../components/ui/Loading.jsx';
import PageHeader from '../../components/ui/PageHeader.jsx';
import { useToastContext } from '../../components/layout/DashboardLayout.jsx';
import { supabase } from '../../services/supabaseClient.js';
import { formatCurrency, formatNumber, formatDate } from '../../utils/helpers.js';
import { fetchSystemSettings, applyReportHeader } from '../../utils/pdfHelper.js';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';

export default function PerbandinganUnit() {
  var { showToast } = useToastContext();
  var [loading, setLoading] = useState(true);
  var [data, setData] = useState([]);
  var [ringkasan, setRingkasan] = useState({});
  var [startDate, setStartDate] = useState('');
  var [endDate, setEndDate] = useState('');

  useEffect(function () { fetchData(); }, [startDate, endDate]);

  async function fetchData() {
    setLoading(true);
    try {
      let queryB = supabase.from('transaksi_beli').select('unit_id, units(nama_unit), total_nilai, total_berat');
      let queryJ = supabase.from('transaksi_jual').select('unit_id, units(nama_unit), total_nilai, total_berat');
      let queryN = supabase.from('nasabah_unit').select('unit_id, units(nama_unit), saldo_saat_ini');

      if (startDate) {
        queryB = queryB.gte('tanggal_transaksi', startDate + 'T00:00:00+08:00');
        queryJ = queryJ.gte('tanggal_transaksi', startDate + 'T00:00:00+08:00');
      }
      if (endDate) {
        queryB = queryB.lte('tanggal_transaksi', endDate + 'T23:59:59+08:00');
        queryJ = queryJ.lte('tanggal_transaksi', endDate + 'T23:59:59+08:00');
      }

      const [resB, resJ, resN] = await Promise.all([queryB, queryJ, queryN]);

      if (resB.error) throw resB.error;
      if (resJ.error) throw resJ.error;
      if (resN.error) throw resN.error;

      const unitMap = {};
      const getU = (id, name) => {
        if (!unitMap[id]) unitMap[id] = { nama_unit: name, unit_id: id, total_beli: 0, total_jual: 0, jml_beli: 0, jml_jual: 0, nasabah: 0, saldoNasabah: 0, stokMasuk: 0, stokKeluar: 0 };
        return unitMap[id];
      };

      (resB.data || []).forEach(b => {
        const u = getU(b.unit_id, b.units?.nama_unit);
        u.total_beli += Number(b.total_nilai || 0);
        u.stokMasuk += Number(b.total_berat || 0);
        u.jml_beli += 1;
      });
      (resJ.data || []).forEach(j => {
        const u = getU(j.unit_id, j.units?.nama_unit);
        u.total_jual += Number(j.total_nilai || 0);
        u.stokKeluar += Number(j.total_berat || 0);
        u.jml_jual += 1;
      });
      (resN.data || []).forEach(n => {
        const u = getU(n.unit_id, n.units?.nama_unit);
        u.nasabah += 1;
        u.saldoNasabah += Number(n.saldo_saat_ini || 0);
      });

      const rows = Object.values(unitMap).map(r => ({
        unit: r.nama_unit || '-',
        unit_id: r.unit_id,
        stokMasuk: Math.round(r.stokMasuk),
        stokKeluar: Math.round(r.stokKeluar),
        saldoNasabah: r.saldoNasabah,
        margin: r.total_jual - r.total_beli,
        jmlBeli: r.jml_beli,
        jmlJual: r.jml_jual,
        nilaiBeli: r.total_beli,
        nilaiJual: r.total_jual,
        jmlNasabah: r.nasabah,
      }));

      setData(rows);
      setRingkasan({
        total_unit: rows.length,
        total_nasabah_aktif: rows.reduce((a, b) => a + b.jmlNasabah, 0),
        total_saldo_nasabah: rows.reduce((a, b) => a + b.saldoNasabah, 0),
        total_margin: rows.reduce((a, b) => a + b.margin, 0)
      });
    } catch (err) {
      showToast('Gagal memuat data: ' + err.message, 'error');
    } finally {
      setLoading(false);
    }
  }

  if (loading) return <Loading message="Memuat perbandingan unit..." />;

  async function handleExportPDF() {
    try {
      const { jsPDF } = await import('jspdf');
      const autoTable = (await import('jspdf-autotable')).default;
      
      const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
      const settings = await fetchSystemSettings();

      const periodText = startDate || endDate
        ? `Periode: ${startDate ? formatDate(startDate) : ''} s/d ${endDate ? formatDate(endDate) : ''}`
        : 'Periode: Semua Periode (Akumulatif)';

      const summaryText = `Ringkasan: ${ringkasan.total_unit || 0} Unit | ${ringkasan.total_nasabah_aktif || 0} Nasabah | Saldo Nasabah: ${formatCurrency(ringkasan.total_saldo_nasabah || 0)} | Total Margin: ${formatCurrency(ringkasan.total_margin || 0)}`;

      const startY = applyReportHeader(doc, {
        title: 'Laporan Perbandingan Kinerja Antar Unit',
        period: periodText,
        extraInfo: [summaryText],
        settings: settings,
      });

      const headers = [['Unit', 'Jml Beli', 'Nilai Beli', 'Jml Jual', 'Nilai Jual', 'Nasabah', 'Saldo', 'Margin']];

      const rows = data.map(r => [
        r.unit,
        r.jmlBeli,
        formatCurrency(r.nilaiBeli),
        r.jmlJual,
        formatCurrency(r.nilaiJual),
        r.jmlNasabah,
        formatCurrency(r.saldoNasabah),
        formatCurrency(r.margin)
      ]);

      rows.push([
        'TOTAL / RINGKASAN',
        data.reduce((a, b) => a + Number(b.jmlBeli || 0), 0),
        formatCurrency(data.reduce((a, b) => a + Number(b.nilaiBeli || 0), 0)),
        data.reduce((a, b) => a + Number(b.jmlJual || 0), 0),
        formatCurrency(data.reduce((a, b) => a + Number(b.nilaiJual || 0), 0)),
        ringkasan.total_nasabah_aktif || 0,
        formatCurrency(ringkasan.total_saldo_nasabah || 0),
        formatCurrency(ringkasan.total_margin || 0)
      ]);

      autoTable(doc, {
        head: headers,
        body: rows,
        startY: startY + 2,
        theme: 'striped',
        headStyles: { 
          fillColor: [0, 96, 56], 
          textColor: 255, 
          fontStyle: 'bold',
          halign: 'center'
        },
        columnStyles: {
          0: { fontStyle: 'bold' },
          1: { halign: 'right' },
          2: { halign: 'right' },
          3: { halign: 'right' },
          4: { halign: 'right' },
          5: { halign: 'right' },
          6: { halign: 'right' },
          7: { halign: 'right' }
        },
        styles: { fontSize: 9, cellPadding: 3 },
        margin: { left: 14, right: 14 }
      });

      doc.save('perbandingan_kinerja_unit.pdf');
      showToast('PDF berhasil diunduh.', 'success');
    } catch (err) {
      console.error('Gagal mengekspor PDF:', err);
      showToast('Gagal membuat PDF: ' + err.message, 'error');
    }
  }

  return (
    <div>
      <PageHeader
        title="Perbandingan Antar Unit"
        subtitle="Perbandingan kinerja seluruh unit Bank Sampah Bala Aga Asri"
        actions={
          <Button variant="primary" size="sm" icon="picture_as_pdf" onClick={handleExportPDF}>Ekspor PDF</Button>
        }
      />

      <Card className="mb-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="Tanggal Mulai"
            type="date"
            value={startDate}
            onChange={function (e) { setStartDate(e.target.value); }}
          />
          <Input
            label="Tanggal Akhir"
            type="date"
            value={endDate}
            onChange={function (e) { setEndDate(e.target.value); }}
          />
        </div>
      </Card>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard icon="business" label="Total Unit" value={formatNumber(ringkasan.total_unit || 0)} />
        <StatCard icon="groups" label="Nasabah Aktif" value={formatNumber(ringkasan.total_nasabah_aktif || 0)} />
        <StatCard icon="payments" label="Total Saldo Nasabah" value={formatCurrency(ringkasan.total_saldo_nasabah || 0)} color="primary" />
        <StatCard icon="trending_up" label="Total Margin" value={formatCurrency(ringkasan.total_margin || 0)} color={ringkasan.total_margin >= 0 ? 'success' : 'danger'} />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 mb-8">
        <Card>
          <h3 className="text-headline-md font-headline text-on-surface mb-6">Nilai Beli vs Jual per Unit</h3>
          <ResponsiveContainer width="100%" height={350}>
            <BarChart data={data}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis dataKey="unit" tick={{ fontSize: 12, fill: '#374151' }} />
              <YAxis tick={{ fontSize: 12, fill: '#6b7280' }} tickFormatter={function (v) { return (v / 1000000).toFixed(1) + 'M'; }} />
              <Tooltip formatter={function (value) { return [formatCurrency(value), undefined]; }} contentStyle={{ borderRadius: '8px', border: '1px solid #e5e7eb' }} />
              <Legend />
              <Bar dataKey="nilaiBeli" name="Nilai Beli" fill="#1f7a4d" radius={[4, 4, 0, 0]} />
              <Bar dataKey="nilaiJual" name="Nilai Jual" fill="#D9A441" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>

        <Card>
          <h3 className="text-headline-md font-headline text-on-surface mb-6">Margin Keuntungan per Unit</h3>
          <ResponsiveContainer width="100%" height={350}>
            <BarChart data={data}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis dataKey="unit" tick={{ fontSize: 12, fill: '#374151' }} />
              <YAxis tick={{ fontSize: 12, fill: '#6b7280' }} tickFormatter={function (v) { return (v / 1000000).toFixed(1) + 'M'; }} />
              <Tooltip formatter={function (value) { return [formatCurrency(value), 'Margin']; }} contentStyle={{ borderRadius: '8px', border: '1px solid #e5e7eb' }} />
              <Bar dataKey="margin" name="Margin" fill="#22C55E" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>
      </div>

      <Card>
        <h3 className="text-headline-md font-headline text-on-surface mb-6">Tabel Perbandingan Detail</h3>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-outline-variant bg-surface">
                <th className="text-left px-4 py-3 text-label-sm text-on-surface-variant">Unit</th>
                <th className="text-right px-4 py-3 text-label-sm text-on-surface-variant">Jml Beli</th>
                <th className="text-right px-4 py-3 text-label-sm text-on-surface-variant">Nilai Beli</th>
                <th className="text-right px-4 py-3 text-label-sm text-on-surface-variant">Jml Jual</th>
                <th className="text-right px-4 py-3 text-label-sm text-on-surface-variant">Nilai Jual</th>
                <th className="text-right px-4 py-3 text-label-sm text-on-surface-variant">Nasabah</th>
                <th className="text-right px-4 py-3 text-label-sm text-on-surface-variant">Saldo</th>
                <th className="text-right px-4 py-3 text-label-sm text-on-surface-variant">Margin</th>
              </tr>
            </thead>
            <tbody>
              {data.map(function (row) {
                return (
                  <tr key={row.unit_id} className="border-b border-outline-variant/50 hover:bg-surface">
                    <td className="px-4 py-3 text-body-md font-semibold text-on-surface">{row.unit}</td>
                    <td className="px-4 py-3 text-right text-body-md">{row.jmlBeli}</td>
                    <td className="px-4 py-3 text-right text-body-md">{formatCurrency(row.nilaiBeli)}</td>
                    <td className="px-4 py-3 text-right text-body-md">{row.jmlJual}</td>
                    <td className="px-4 py-3 text-right text-body-md">{formatCurrency(row.nilaiJual)}</td>
                    <td className="px-4 py-3 text-right text-body-md">{row.jmlNasabah}</td>
                    <td className="px-4 py-3 text-right text-body-md font-semibold">{formatCurrency(row.saldoNasabah)}</td>
                    <td className="px-4 py-3 text-right text-body-md font-semibold text-success">{formatCurrency(row.margin)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
