import { useState, useEffect, useCallback } from 'react';
import Card, { StatCard } from '../../components/ui/Card.jsx';
import Button from '../../components/ui/Button.jsx';
import Input from '../../components/ui/Input.jsx';
import Select from '../../components/ui/Select.jsx';
import Table from '../../components/ui/Table.jsx';
import PageHeader from '../../components/ui/PageHeader.jsx';
import StatusBadge from '../../components/ui/StatusBadge.jsx';
import { useToastContext } from '../../components/layout/DashboardLayout.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useUnits } from '../../context/UnitContext.jsx';
import { supabase } from '../../services/supabaseClient.js';
import UnitSelector from '../../components/ui/UnitSelector.jsx';
import { formatCurrency, formatNumber, formatDate } from '../../utils/helpers.js';
import { fetchSystemSettings, applyReportHeader } from '../../utils/pdfHelper.js';

var JENIS_LAPORAN = [
  { value: 'transaksi_beli', label: 'Transaksi Beli' },
  { value: 'transaksi_jual', label: 'Transaksi Jual' },
  { value: 'saldo_nasabah', label: 'Saldo Nasabah' },
  { value: 'stok', label: 'Stok Sampah' },
  { value: 'keuangan', label: 'Keuangan / Margin' },
  { value: 'pengajuan_penarikan', label: 'Pengajuan Penarikan' },
];

function getColumns(jenisLaporan) {
  switch (jenisLaporan) {
    case 'transaksi_beli':
      return [
        { header: 'Kode', key: 'kode_transaksi', className: 'font-semibold text-primary-container text-sm' },
        { header: 'Nasabah', key: 'nama_nasabah' },
        { header: 'Unit', key: 'nama_unit' },
        { header: 'Berat', align: 'right', render: function (r) { return (r.total_berat || 0).toFixed(1) + ' kg'; } },
        { header: 'Nilai', align: 'right', render: function (r) { return <span className="font-semibold">{formatCurrency(r.total_nilai)}</span>; } },
        { header: 'Tanggal', render: function (r) { return formatDate(r.tanggal_transaksi); } },
        { header: 'Status', key: 'status' },
      ];
    case 'transaksi_jual':
      return [
        { header: 'Kode', key: 'kode_transaksi', className: 'font-semibold text-primary-container text-sm' },
        { header: 'Pengepul', key: 'nama_pengepul' },
        { header: 'Unit', key: 'nama_unit' },
        { header: 'Berat', align: 'right', render: function (r) { return (r.total_berat || 0).toFixed(1) + ' kg'; } },
        { header: 'Nilai', align: 'right', render: function (r) { return <span className="font-semibold">{formatCurrency(r.total_nilai)}</span>; } },
        { header: 'Tanggal', render: function (r) { return formatDate(r.tanggal_transaksi); } },
        { header: 'Status', key: 'status' },
      ];
    case 'saldo_nasabah':
      return [
        { header: 'Nasabah', key: 'nama_nasabah' },
        { header: 'Unit', key: 'nama_unit' },
        { header: 'Kode', key: 'kode_nasabah_unit' },
        { header: 'Saldo', align: 'right', render: function (r) { return <span className="font-semibold">{formatCurrency(r.saldo_saat_ini)}</span>; } },
        { header: 'Total Penarikan', align: 'right', render: function (r) { return <span className="font-semibold text-warning">{formatCurrency(r.total_penarikan)}</span>; } },
      ];
    case 'stok':
      return [
        { header: 'Unit', key: 'nama_unit' },
        { header: 'Kategori', key: 'kategori' },
        { header: 'Jenis Sampah', key: 'nama_jenis' },
        { header: 'Satuan', key: 'satuan' },
        { header: 'Berat Tersedia', align: 'right', render: function (r) { return (r.berat_tersedia || 0).toFixed(1) + ' kg'; } },
      ];
    case 'keuangan':
      return [
        { header: 'Unit', key: 'nama_unit' },
        { header: 'Total Beli', align: 'right', render: function (r) { return formatCurrency(r.total_beli); } },
        { header: 'Total Jual', align: 'right', render: function (r) { return formatCurrency(r.total_jual); } },
        { header: 'Margin', align: 'right', render: function (r) { return <span className={'font-semibold ' + (r.margin >= 0 ? 'text-success' : 'text-danger')}>{formatCurrency(r.margin)}</span>; } },
        { header: 'Jml Beli', align: 'right', key: 'jml_transaksi_beli' },
        { header: 'Jml Jual', align: 'right', key: 'jml_transaksi_jual' },
      ];
    case 'pengajuan_penarikan':
      return [
        { header: 'Kode', key: 'kode_pengajuan', className: 'font-semibold text-primary-container text-sm' },
        { header: 'Nasabah', key: 'nama_nasabah' },
        { header: 'Unit', key: 'nama_unit' },
        { header: 'Jumlah', align: 'right', render: function (r) { return <span className="font-semibold">{formatCurrency(r.jumlah)}</span>; } },
        { header: 'Metode', key: 'metode' },
        { header: 'Status', render: function (r) { return <StatusBadge status={r.status} />; } },
        { header: 'Tanggal', render: function (r) { return formatDate(r.tanggal_pengajuan); } },
      ];
    case 'volume_lh':
      return [
        { header: 'Unit', key: 'nama_unit' },
        { header: 'Organik (kg)', align: 'right', render: function (r) { return (r.organik || 0).toFixed(1); } },
        { header: 'Anorganik (kg)', align: 'right', render: function (r) { return (r.anorganik || 0).toFixed(1); } },
        { header: 'Residu (kg)', align: 'right', render: function (r) { return (r.residu || 0).toFixed(1); } },
        { header: 'Total (kg)', align: 'right', render: function (r) { return <span className="font-semibold">{((r.organik || 0) + (r.anorganik || 0) + (r.residu || 0)).toFixed(1)}</span>; } },
        { header: '% Teralihkan', align: 'right', render: function (r) { var t = (r.organik || 0) + (r.anorganik || 0) + (r.residu || 0); var p = t > 0 ? (((r.organik || 0) + (r.anorganik || 0)) / t * 100) : 0; return <span className={p >= 80 ? 'text-success font-semibold' : 'text-warning font-semibold'}>{p.toFixed(1)}%</span>; } },
      ];
    case 'gabungan_unit':
      return [
        { header: 'Unit', key: 'nama_unit' },
        { header: 'Jml Beli', align: 'right', key: 'jml_transaksi_beli' },
        { header: 'Nilai Beli', align: 'right', render: function (r) { return formatCurrency(r.total_nilai_beli); } },
        { header: 'Jml Jual', align: 'right', key: 'jml_transaksi_jual' },
        { header: 'Nilai Jual', align: 'right', render: function (r) { return formatCurrency(r.total_nilai_jual); } },
        { header: 'Margin', align: 'right', render: function (r) { var m = (r.total_nilai_jual || 0) - (r.total_nilai_beli || 0); return <span className={'font-semibold ' + (m >= 0 ? 'text-success' : 'text-danger')}>{formatCurrency(m)}</span>; } },
        { header: 'Nasabah Aktif', align: 'right', key: 'nasabah_aktif' },
      ];
    default:
      return [];
  }
}

export default function Laporan() {
  var { showToast } = useToastContext();
  var { isPetugas } = useAuth();
  var { selectedUnit: unit } = useUnits();
  var [jenisLaporan, setJenisLaporan] = useState('transaksi_beli');
  var [startDate, setStartDate] = useState('');
  var [endDate, setEndDate] = useState('');
  var [dataLoading, setDataLoading] = useState(false);
  var [ringkasan, setRingkasan] = useState({});
  var [rows, setRows] = useState([]);

  var fetchData = useCallback(async function () {
    setDataLoading(true);
    try {
      let r = [], s = {};

      if (jenisLaporan === 'transaksi_beli') {
        let q = supabase.from('transaksi_beli').select('*, nasabah_unit(nasabah(nama)), units(nama_unit)');
        if (unit) q = q.eq('unit_id', unit);
        if (startDate) q = q.gte('tanggal_transaksi', startDate + 'T00:00:00+08:00');
        if (endDate) q = q.lte('tanggal_transaksi', endDate + 'T23:59:59+08:00');
        const { data, error } = await q;
        if (error) throw error;
        r = (data || []).map(d => ({
          kode_transaksi: d.kode_transaksi,
          nama_nasabah: d.nasabah_unit?.nasabah?.nama || '-',
          nama_unit: d.units?.nama_unit || '-',
          total_berat: d.total_berat,
          total_nilai: d.total_nilai,
          tanggal_transaksi: d.tanggal_transaksi,
          status: 'Selesai'
        }));
        s = {
          total_transaksi: r.length,
          total_berat: r.reduce((a, b) => a + Number(b.total_berat || 0), 0),
          total_nilai: r.reduce((a, b) => a + Number(b.total_nilai || 0), 0)
        };
      } 
      else if (jenisLaporan === 'transaksi_jual') {
        let q = supabase.from('transaksi_jual').select('*, pengepul(nama_pengepul), units(nama_unit)');
        if (unit) q = q.eq('unit_id', unit);
        if (startDate) q = q.gte('tanggal_transaksi', startDate + 'T00:00:00+08:00');
        if (endDate) q = q.lte('tanggal_transaksi', endDate + 'T23:59:59+08:00');
        const { data, error } = await q;
        if (error) throw error;
        r = (data || []).map(d => ({
          kode_transaksi: d.kode_transaksi,
          nama_pengepul: d.pengepul?.nama_pengepul || '-',
          nama_unit: d.units?.nama_unit || '-',
          total_berat: d.total_berat,
          total_nilai: d.total_nilai,
          tanggal_transaksi: d.tanggal_transaksi,
          status: 'Selesai'
        }));
        s = {
          total_transaksi: r.length,
          total_berat: r.reduce((a, b) => a + Number(b.total_berat || 0), 0),
          total_nilai: r.reduce((a, b) => a + Number(b.total_nilai || 0), 0)
        };
      }
      else if (jenisLaporan === 'saldo_nasabah') {
        let q = supabase.from('nasabah_unit').select('*, nasabah(nama), units(nama_unit), mutasi_saldo(jumlah, jenis_mutasi)');
        if (unit) q = q.eq('unit_id', unit);
        const { data, error } = await q;
        if (error) throw error;
        r = (data || []).map(d => {
          const mutasi = d.mutasi_saldo || [];
          const penarikan = mutasi.filter(m => m.jenis_mutasi === 'debit_penarikan').reduce((a, b) => a + Number(Math.abs(b.jumlah)), 0);
          return {
            nama_nasabah: d.nasabah?.nama || '-',
            nama_unit: d.units?.nama_unit || '-',
            kode_nasabah_unit: d.kode_nasabah_unit,
            saldo_saat_ini: d.saldo_saat_ini,
            total_penarikan: penarikan
          }
        });
        s = {
          total_nasabah: r.length,
          total_saldo: r.reduce((a, b) => a + Number(b.saldo_saat_ini || 0), 0)
        };
      }
      else if (jenisLaporan === 'stok') {
        let q = supabase.from('stok_sampah').select('*, units(nama_unit), jenis_sampah(nama_jenis, satuan, kategori_sampah(nama_kategori))');
        if (unit) q = q.eq('unit_id', unit);
        const { data, error } = await q;
        if (error) throw error;
        r = (data || []).map(d => ({
          nama_unit: d.units?.nama_unit || '-',
          kategori: d.jenis_sampah?.kategori_sampah?.nama_kategori || 'Lainnya',
          nama_jenis: d.jenis_sampah?.nama_jenis || '-',
          satuan: d.jenis_sampah?.satuan || 'kg',
          berat_tersedia: d.berat_tersedia
        }));
        s = {
          total_item: r.length,
          total_berat: r.reduce((a, b) => a + Number(b.berat_tersedia || 0), 0)
        };
      }
      else if (jenisLaporan === 'keuangan' || jenisLaporan === 'gabungan_unit') {
        let qb = supabase.from('transaksi_beli').select('unit_id, units(nama_unit), total_nilai');
        let qj = supabase.from('transaksi_jual').select('unit_id, units(nama_unit), total_nilai');
        if (unit) { qb = qb.eq('unit_id', unit); qj = qj.eq('unit_id', unit); }
        if (startDate) { qb = qb.gte('tanggal_transaksi', startDate + 'T00:00:00+08:00'); qj = qj.gte('tanggal_transaksi', startDate + 'T00:00:00+08:00'); }
        if (endDate) { qb = qb.lte('tanggal_transaksi', endDate + 'T23:59:59+08:00'); qj = qj.lte('tanggal_transaksi', endDate + 'T23:59:59+08:00'); }
        
        const [resB, resJ, resN] = await Promise.all([
          qb, qj, supabase.from('nasabah_unit').select('unit_id, units(nama_unit)')
        ]);

        const unitMap = {};
        const getU = (id, name) => {
          if (!unitMap[id]) unitMap[id] = { nama_unit: name, total_beli: 0, total_jual: 0, jml_beli: 0, jml_jual: 0, nasabah: 0 };
          return unitMap[id];
        };

        (resB.data || []).forEach(b => {
          const u = getU(b.unit_id, b.units?.nama_unit);
          u.total_beli += Number(b.total_nilai || 0);
          u.jml_beli += 1;
        });
        (resJ.data || []).forEach(j => {
          const u = getU(j.unit_id, j.units?.nama_unit);
          u.total_jual += Number(j.total_nilai || 0);
          u.jml_jual += 1;
        });
        (resN.data || []).forEach(n => {
          if (unit && n.unit_id !== unit) return;
          const u = getU(n.unit_id, n.units?.nama_unit);
          u.nasabah += 1;
        });

        r = Object.values(unitMap).map(u => ({
          nama_unit: u.nama_unit || '-',
          total_beli: u.total_beli,
          total_nilai_beli: u.total_beli,
          total_jual: u.total_jual,
          total_nilai_jual: u.total_jual,
          margin: u.total_jual - u.total_beli,
          jml_transaksi_beli: u.jml_beli,
          jml_transaksi_jual: u.jml_jual,
          nasabah_aktif: u.nasabah
        }));

        s = {
          total_beli: r.reduce((a, b) => a + b.total_beli, 0),
          total_jual: r.reduce((a, b) => a + b.total_jual, 0),
          total_margin: r.reduce((a, b) => a + b.margin, 0),
          total_unit: r.length
        };
      }
      else if (jenisLaporan === 'pengajuan_penarikan') {
        let q = supabase.from('pengajuan_penarikan').select('*, nasabah_unit(nasabah(nama)), units(nama_unit)');
        if (unit) q = q.eq('unit_id', unit);
        if (startDate) q = q.gte('tanggal_pengajuan', startDate + 'T00:00:00+08:00');
        if (endDate) q = q.lte('tanggal_pengajuan', endDate + 'T23:59:59+08:00');
        const { data, error } = await q;
        if (error) throw error;
        r = (data || []).map(d => ({
          kode_pengajuan: d.kode_pengajuan,
          nama_nasabah: d.nasabah_unit?.nasabah?.nama || '-',
          nama_unit: d.units?.nama_unit || '-',
          jumlah: d.jumlah,
          metode: d.metode,
          status: d.status,
          tanggal_pengajuan: d.tanggal_pengajuan
        }));
        s = {
          menunggu: r.filter(x => x.status === 'menunggu_persetujuan').length,
          disetujui: r.filter(x => x.status === 'disetujui').length,
          ditolak: r.filter(x => x.status === 'ditolak').length,
          total_disetujui: r.filter(x => x.status === 'disetujui').reduce((a, b) => a + Number(b.jumlah), 0)
        };
      }
      else if (jenisLaporan === 'volume_lh') {
        // Fetch detail transaksi beli for volume LH
        let q = supabase.from('transaksi_beli_detail').select('*, transaksi_beli!inner(unit_id, units(nama_unit), tanggal_transaksi), jenis_sampah(kategori_sampah(nama_kategori))');
        if (unit) q = q.eq('transaksi_beli.unit_id', unit);
        if (startDate) q = q.gte('transaksi_beli.tanggal_transaksi', startDate + 'T00:00:00+08:00');
        if (endDate) q = q.lte('transaksi_beli.tanggal_transaksi', endDate + 'T23:59:59+08:00');
        const { data, error } = await q;
        if (error) throw error;
        
        const unitMap = {};
        (data || []).forEach(d => {
          const uid = d.transaksi_beli?.unit_id;
          if (!unitMap[uid]) unitMap[uid] = { nama_unit: d.transaksi_beli?.units?.nama_unit, organik: 0, anorganik: 0, residu: 0 };
          const kat = (d.jenis_sampah?.kategori_sampah?.nama_kategori || '').toLowerCase();
          if (kat.includes('organik')) unitMap[uid].organik += Number(d.berat_kg);
          else if (kat.includes('residu')) unitMap[uid].residu += Number(d.berat_kg);
          else unitMap[uid].anorganik += Number(d.berat_kg);
        });
        r = Object.values(unitMap);
      }

      setRingkasan(s);
      setRows(r);
    } catch (err) {
      showToast('Gagal memuat laporan: ' + err.message, 'error');
    } finally {
      setDataLoading(false);
    }
  }, [jenisLaporan, unit, startDate, endDate, showToast]);

  useEffect(function () { fetchData(); }, [fetchData]);

  function handleExportExcel() {
    if (rows.length === 0) { showToast('Tidak ada data untuk diekspor.', 'error'); return; }

    var headers = [];
    var keys = [];
    var cols = getColumns(jenisLaporan);
    for (var c = 0; c < cols.length; c++) {
      headers.push(cols[c].header);
      keys.push(cols[c].key || cols[c].header.toLowerCase().replace(/\s+/g, '_'));
    }

    var exportData = [headers];
    for (var i = 0; i < rows.length; i++) {
      var row = rows[i];
      var exportRow = [];
      for (var k = 0; k < keys.length; k++) {
        var val = row[keys[k]];
        if (val === undefined || val === null) val = '';
        exportRow.push(String(val));
      }
      exportData.push(exportRow);
    }

    import('xlsx').then(function (XLSX) {
      var wb = XLSX.utils.book_new();
      var ws = XLSX.utils.aoa_to_sheet(exportData);
      XLSX.utils.book_append_sheet(wb, ws, 'Laporan');
      XLSX.writeFile(wb, 'laporan_' + jenisLaporan + '.xlsx');
    }).catch(function () {
      showToast('Gagal membuat file Excel.', 'error');
    });
  }

  async function handleExportPDF() {
    if (rows.length === 0) { showToast('Tidak ada data untuk diekspor.', 'error'); return; }

    var cols = getColumns(jenisLaporan);
    var head = cols.map(function (c) { return c.header; });
    var body = rows.map(function (row) {
      return cols.map(function (c) {
        if (c.render) {
          var node = c.render(row);
          return extractText(node);
        }
        var key = c.key;
        return key && row[key] !== undefined && row[key] !== null ? String(row[key]) : '';
      });
    });

    try {
      var { jsPDF } = await import('jspdf');
      var autoTable = (await import('jspdf-autotable')).default;
      var doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });

      var settings = await fetchSystemSettings();
      var label = JENIS_LAPORAN.find(function (j) { return j.value === jenisLaporan; });
      var title = 'Laporan ' + (label ? label.label : jenisLaporan);
      var periodText = startDate || endDate
        ? `Periode: ${startDate ? formatDate(startDate) : ''} s/d ${endDate ? formatDate(endDate) : ''}`
        : 'Periode: Semua Data';

      var startY = applyReportHeader(doc, {
        title: title,
        period: periodText,
        settings: settings,
      });

      autoTable(doc, {
        head: [head],
        body: body,
        startY: startY + 2,
        styles: { fontSize: 8, cellPadding: 2.5 },
        headStyles: { fillColor: [0, 96, 56], textColor: 255, fontStyle: 'bold' },
        alternateRowStyles: { fillColor: [245, 247, 250] },
      });

      doc.save('laporan_' + jenisLaporan + '.pdf');
      showToast('PDF berhasil diunduh.', 'success');
    } catch (err) {
      showToast('Gagal membuat PDF: ' + err.message, 'error');
    }
  }

  function extractText(node) {
    if (node === null || node === undefined || typeof node === 'boolean') return '';
    if (typeof node === 'string' || typeof node === 'number') return String(node);
    if (Array.isArray(node)) return node.map(extractText).join('');
    if (typeof node === 'object') {
      if (typeof node.type === 'function') {
        return extractText(node.type(node.props));
      }
      if (node.props) {
        return extractText(node.props.children);
      }
    }
    return '';
  }

  return (
    <div>
      <PageHeader
        title="Laporan"
        subtitle="Laporan operasional dan keuangan Bank Sampah Bala Aga Asri"
        actions={
          <div className="flex gap-2">
            <Button variant="secondary" size="sm" icon="download" onClick={handleExportExcel}>Excel</Button>
            <Button variant="primary" size="sm" icon="picture_as_pdf" onClick={handleExportPDF}>PDF</Button>
          </div>
        }
      />

      <Card className="mb-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <Select
            label="Jenis Laporan"
            options={JENIS_LAPORAN.concat(
              !isPetugas ? [
                { value: 'gabungan_unit', label: 'Gabungan Unit' },
                { value: 'volume_lh', label: 'Volume Sampah (LH)' },
              ] : []
            )}
            value={jenisLaporan}
            onChange={setJenisLaporan}
          />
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
          {!isPetugas && (
            <UnitSelector label="Unit" />
          )}
        </div>
      </Card>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {jenisLaporan === 'transaksi_beli' || jenisLaporan === 'transaksi_jual' ? (
          <>
            <StatCard icon="receipt_long" label="Total Transaksi" value={formatNumber(ringkasan.total_transaksi || 0)} />
            <StatCard icon="inventory_2" label="Total Berat" value={(ringkasan.total_berat || 0).toFixed(1) + ' kg'} />
            <StatCard icon="payments" label="Total Nilai" value={formatCurrency(ringkasan.total_nilai || 0)} color="primary" />
          </>
        ) : jenisLaporan === 'saldo_nasabah' ? (
          <>
            <StatCard icon="groups" label="Total Nasabah" value={formatNumber(ringkasan.total_nasabah || 0)} />
            <StatCard icon="payments" label="Total Saldo" value={formatCurrency(ringkasan.total_saldo || 0)} color="primary" />
          </>
        ) : jenisLaporan === 'stok' ? (
          <>
            <StatCard icon="inventory_2" label="Total Item Stok" value={formatNumber(ringkasan.total_item || 0)} />
            <StatCard icon="scale" label="Total Berat" value={(ringkasan.total_berat || 0).toFixed(1) + ' kg'} />
          </>
        ) : jenisLaporan === 'keuangan' ? (
          <>
            <StatCard icon="trending_down" label="Total Beli" value={formatCurrency(ringkasan.total_beli || 0)} />
            <StatCard icon="trending_up" label="Total Jual" value={formatCurrency(ringkasan.total_jual || 0)} />
            <StatCard icon="payments" label="Margin" value={formatCurrency(ringkasan.total_margin || 0)} color={(ringkasan.total_margin >= 0 ? 'success' : 'danger')} />
          </>
        ) : jenisLaporan === 'pengajuan_penarikan' ? (
          <>
            <StatCard icon="hourglass" label="Menunggu" value={formatNumber(ringkasan.menunggu || 0)} color="warning" />
            <StatCard icon="check_circle" label="Disetujui" value={formatNumber(ringkasan.disetujui || 0)} color="success" />
            <StatCard icon="cancel" label="Ditolak" value={formatNumber(ringkasan.ditolak || 0)} color="danger" />
            <StatCard icon="payments" label="Total Disetujui" value={formatCurrency(ringkasan.total_disetujui || 0)} color="primary" />
          </>
        ) : jenisLaporan === 'volume_lh' ? (
          <>
            <StatCard icon="compost" label="Unit" value={formatNumber(rows.length || 0)} />
          </>
        ) : jenisLaporan === 'gabungan_unit' ? (
          <>
            <StatCard icon="apartment" label="Total Unit" value={formatNumber(ringkasan.total_unit || 0)} />
          </>
        ) : null}
      </div>

      <Card padding={false}>
        {dataLoading ? (
          <div className="py-16 flex justify-center"><div className="animate-spin w-8 h-8 border-2 border-primary border-t-transparent rounded-full" /></div>
        ) : (
          <Table columns={getColumns(jenisLaporan)} data={rows} emptyMessage="Tidak ada data laporan" pageSize={25} />
        )}
      </Card>
    </div>
  );
}
