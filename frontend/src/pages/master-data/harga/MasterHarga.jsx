import { useState, useEffect } from 'react';
import Card from '../../../components/ui/Card.jsx';
import Button from '../../../components/ui/Button.jsx';
import Input from '../../../components/ui/Input.jsx';
import Table from '../../../components/ui/Table.jsx';
import PageHeader from '../../../components/ui/PageHeader.jsx';
import Loading from '../../../components/ui/Loading.jsx';
import { useToastContext } from '../../../components/layout/DashboardLayout.jsx';
import { useAuth } from '../../../context/AuthContext.jsx';
import { supabase } from '../../../services/supabaseClient.js';
import { formatCurrency, formatDateTime } from '../../../utils/helpers.js';

export default function MasterHarga() {
  const { showToast } = useToastContext();
  const { isSuperAdmin, user } = useAuth();

  const [harga, setHarga] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');

  const [showUbah, setShowUbah] = useState(false);
  const [showHistori, setShowHistori] = useState(false);
  const [selected, setSelected] = useState(null);
  const [historiData, setHistoriData] = useState([]);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ harga_beli: '', harga_jual: '', tanggal_berlaku: '' });

  useEffect(() => { fetchData(); }, []);

  async function fetchData() {
    setLoading(true); setError('');
    try { 
      const { data: jenisData, error: jenisError } = await supabase.from('jenis_sampah').select('*, kategori_sampah(nama_kategori)');
      if (jenisError) throw jenisError;

      const { data: beliData, error: beliError } = await supabase.from('harga_beli').select('*').order('tanggal_berlaku', { ascending: false });
      if (beliError) throw beliError;

      const { data: jualData, error: jualError } = await supabase.from('harga_jual').select('*').order('tanggal_berlaku', { ascending: false });
      if (jualError) throw jualError;

      const merged = jenisData.map(j => {
        const latestBeli = beliData.find(b => b.jenis_sampah_id === j.id);
        const latestJual = jualData.find(jual => jual.jenis_sampah_id === j.id);
        return {
          ...j,
          nama_jenis: j.nama_jenis,
          satuan: j.satuan,
          harga_beli: latestBeli ? latestBeli.harga_satuan : 0,
          harga_jual: latestJual ? latestJual.harga_satuan : 0,
          jenis_sampah_id: j.id,
        };
      });
      setHarga(merged); 
    }
    catch (err) { setError(err.message); }
    finally { setLoading(false); }
  }

  async function openUbah(row) {
    setSelected(row);
    setForm({
      harga_beli: row.harga_beli || '',
      harga_jual: row.harga_jual || '',
      tanggal_berlaku: new Date().toISOString().split('T')[0],
    });
    setShowUbah(true);
  }

  async function openHistori(row) {
    setSelected(row);
    try {
      const { data: beliData } = await supabase.from('harga_beli').select('*').eq('jenis_sampah_id', row.jenis_sampah_id).order('tanggal_berlaku', { ascending: false });
      const { data: jualData } = await supabase.from('harga_jual').select('*').eq('jenis_sampah_id', row.jenis_sampah_id).order('tanggal_berlaku', { ascending: false });
      
      const histori = [];
      (beliData || []).forEach(b => histori.push({ jenis: 'Beli', harga: b.harga_satuan, tanggal: b.tanggal_berlaku }));
      (jualData || []).forEach(j => histori.push({ jenis: 'Jual', harga: j.harga_satuan, tanggal: j.tanggal_berlaku }));
      histori.sort((a, b) => new Date(b.tanggal) - new Date(a.tanggal));
      setHistoriData(histori);
    } catch {
      setHistoriData([]);
    }
    setShowHistori(true);
  }

  async function handleSave(e) {
    e.preventDefault(); setSaving(true);
    try {
      if (form.harga_beli !== '') {
        const { error } = await supabase.from('harga_beli').insert({
          jenis_sampah_id: selected.jenis_sampah_id,
          harga_satuan: parseFloat(form.harga_beli),
          tanggal_berlaku: form.tanggal_berlaku || new Date().toISOString().split('T')[0],
          dibuat_oleh: user?.id
        });
        if (error) throw error;
      }
      if (form.harga_jual !== '') {
        const { error } = await supabase.from('harga_jual').insert({
          jenis_sampah_id: selected.jenis_sampah_id,
          harga_satuan: parseFloat(form.harga_jual),
          tanggal_berlaku: form.tanggal_berlaku || new Date().toISOString().split('T')[0],
          dibuat_oleh: user?.id
        });
        if (error) throw error;
      }
      showToast('Harga berhasil diperbarui. Riwayat tercatat.', 'success');
      setShowUbah(false); fetchData();
    } catch (err) { showToast(err.message, 'error'); }
    finally { setSaving(false); }
  }

  const filtered = harga.filter((h) => h.nama_jenis.toLowerCase().includes(search.toLowerCase()));

  const columns = [
    { header: 'Jenis Sampah', render: (row) => <span className="font-semibold">{row.nama_jenis}</span> },
    { header: 'Satuan', key: 'satuan' },
    { header: 'Harga Beli', render: (row) => <span className="font-semibold text-primary">{formatCurrency(row.harga_beli)}</span> },
    { header: 'Harga Jual', render: (row) => <span className={row.harga_jual === 0 ? 'text-warning font-semibold' : 'font-semibold text-on-surface'}>{row.harga_jual === 0 ? '0 (Belum diisi)' : formatCurrency(row.harga_jual)}</span> },
    ...(isSuperAdmin ? [{ header: 'Aksi', render: (row) => (
      <div className="flex items-center gap-2">
        <Button variant="secondary" size="sm" onClick={() => openUbah(row)}>Ubah Harga</Button>
        <button onClick={() => openHistori(row)} className="text-label-sm text-on-surface-variant hover:text-primary transition-colors">Riwayat</button>
      </div>
    )}] : []),
  ];

  if (loading) return <Loading message="Memuat data harga..." />;
  if (error) return <div className="text-center py-16"><p className="text-danger mb-4">{error}</p><Button variant="secondary" onClick={fetchData}>Coba Lagi</Button></div>;

  return (
    <div>
      <PageHeader title="Daftar Harga (Global)" subtitle={`${harga.length} jenis sampah — berlaku untuk seluruh 7 unit. Harga diubah = baris baru (histori).`} />
      <div className="mb-6 max-w-md">
        <div className="relative">
          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant text-[20px]">search</span>
          <input type="text" placeholder="Cari jenis sampah..." value={search} onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-surface border border-outline-variant rounded-xl text-body-md focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent" />
        </div>
      </div>
      <Card padding={false}><Table columns={columns} data={filtered} emptyMessage="Tidak ada data" pageSize={15} /></Card>

      {/* Modal Ubah Harga */}
      {showUbah && selected && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/30" onClick={() => setShowUbah(false)} />
          <div className="relative bg-surface rounded-2xl shadow-xl w-full max-w-lg max-h-[85vh] overflow-auto">
            <div className="flex items-center justify-between p-6 border-b border-outline-variant">
              <h3 className="font-headline text-headline-md text-on-surface">Ubah Harga — {selected.nama_jenis}</h3>
              <button onClick={() => setShowUbah(false)} className="p-1 hover:bg-surface-container-low rounded-lg"><span className="material-symbols-outlined text-on-surface-variant">close</span></button>
            </div>
            <form className="p-6 space-y-4" onSubmit={handleSave}>
              <div className="p-4 bg-primary-light/30 rounded-xl text-label-sm text-primary">
                <span className="material-symbols-outlined text-[16px] align-middle">info</span>
                {' '}Harga baru akan menjadi baris baru (histori). Harga lama tetap tersimpan untuk transaksi sebelumnya.
              </div>

              <div className="p-4 bg-surface-bright rounded-xl border border-outline-variant space-y-2">
                <div className="flex justify-between text-body-md">
                  <span className="text-on-surface-variant">Harga Beli Saat Ini</span>
                  <span className="font-semibold text-primary">{formatCurrency(selected.harga_beli)}/{selected.satuan}</span>
                </div>
                <div className="flex justify-between text-body-md">
                  <span className="text-on-surface-variant">Harga Jual Saat Ini</span>
                  <span className="font-semibold">{selected.harga_jual === 0 ? 'Belum diisi' : `${formatCurrency(selected.harga_jual)}/${selected.satuan}`}</span>
                </div>
              </div>

              <Input label="Harga Beli Baru (Rp)" placeholder={`Saat ini: ${selected.harga_beli}`} inputMode="decimal" value={form.harga_beli} onChange={(e) => setForm({ ...form, harga_beli: e.target.value })}
                hint={`Kosongkan jika tidak ingin mengubah harga beli. Satuan: per ${selected.satuan}`} />
              <Input label="Harga Jual Baru (Rp)" placeholder={`Saat ini: ${selected.harga_jual}`} inputMode="decimal" value={form.harga_jual} onChange={(e) => setForm({ ...form, harga_jual: e.target.value })}
                hint={`Kosongkan jika tidak ingin mengubah harga jual. Satuan: per ${selected.satuan}`} />
              <Input label="Tanggal Mulai Berlaku" type="date" value={form.tanggal_berlaku} onChange={(e) => setForm({ ...form, tanggal_berlaku: e.target.value })} />

              <div className="flex gap-3 justify-end pt-4">
                <Button variant="outline" onClick={() => setShowUbah(false)}>Batal</Button>
                <Button type="submit" icon="save" loading={saving}>Simpan Harga Baru</Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Histori Harga */}
      {showHistori && selected && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/30" onClick={() => setShowHistori(false)} />
          <div className="relative bg-surface rounded-2xl shadow-xl w-full max-w-lg max-h-[85vh] overflow-auto">
            <div className="flex items-center justify-between p-6 border-b border-outline-variant">
              <h3 className="font-headline text-headline-md text-on-surface">Histori Harga — {selected.nama_jenis}</h3>
              <button onClick={() => setShowHistori(false)} className="p-1 hover:bg-surface-container-low rounded-lg"><span className="material-symbols-outlined text-on-surface-variant">close</span></button>
            </div>
            <div className="p-6">
              <p className="text-label-sm text-on-surface-variant mb-4">Setiap perubahan harga tercatat sebagai riwayat. Transaksi lama tetap menggunakan harga saat transaksi terjadi.</p>
              {historiData.length === 0 ? (
                <p className="text-center py-8 text-on-surface-variant">Belum ada riwayat harga.</p>
              ) : (
                <table className="w-full">
                  <thead><tr className="border-b border-outline-variant bg-surface-container-low"><th className="text-left px-4 py-2 text-label-sm">Jenis</th><th className="text-right px-4 py-2 text-label-sm">Harga</th><th className="text-left px-4 py-2 text-label-sm">Berlaku</th></tr></thead>
                  <tbody className="divide-y divide-outline-variant/50">
                    {historiData.map((h, i) => (
                      <tr key={i}><td className="px-4 py-3 text-body-md">{h.jenis}</td><td className="px-4 py-3 text-right text-body-md font-semibold">{formatCurrency(h.harga)}</td><td className="px-4 py-3 text-body-md text-on-surface-variant">{formatDateTime(h.tanggal)}</td></tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
