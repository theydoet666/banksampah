import { useState, useEffect } from 'react';
import Card from '../../../components/ui/Card.jsx';
import Button from '../../../components/ui/Button.jsx';
import Input from '../../../components/ui/Input.jsx';
import Table from '../../../components/ui/Table.jsx';
import StatusBadge from '../../../components/ui/StatusBadge.jsx';
import PageHeader from '../../../components/ui/PageHeader.jsx';
import Loading from '../../../components/ui/Loading.jsx';
import { useToastContext } from '../../../components/layout/DashboardLayout.jsx';
import { supabase } from '../../../services/supabaseClient.js';
import { showConfirmDialog } from '../../../utils/sweetalert.js';

export default function MasterPengepul() {
  const { showToast } = useToastContext();
  const [pengepul, setPengepul] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ nama_pengepul: '', alamat: '', kontak: '', catatan: '' });

  useEffect(() => { fetchData(); }, []);

  async function fetchData() {
    setLoading(true); setError('');
    try { 
      const { data, error: err } = await supabase.from('pengepul').select('*').order('nama_pengepul');
      if (err) throw err;
      setPengepul(data || []); 
    }
    catch (err) { setError(err.message); }
    finally { setLoading(false); }
  }

  function openAdd() { setEditing(null); setForm({ nama_pengepul: '', alamat: '', kontak: '', catatan: '' }); setShowForm(true); }
  function openEdit(row) { setEditing(row); setForm({ nama_pengepul: row.nama_pengepul, alamat: row.alamat || '', kontak: row.kontak || '', catatan: row.catatan || '' }); setShowForm(true); }

  async function handleSave(e) {
    e.preventDefault(); setSaving(true);
    try {
      const payload = { ...form };
      if (editing) payload.id = editing.id;
      
      const { error: err } = await supabase.from('pengepul').upsert(payload);
      if (err) throw err;
      
      showToast(editing ? 'Pengepul diperbarui.' : 'Pengepul ditambahkan.', 'success');
      setShowForm(false); fetchData();
    } catch (err) { showToast(err.message, 'error'); }
    finally { setSaving(false); }
  }

  async function handleNonaktifkan(row) {
    const result = await showConfirmDialog({
      title: 'Nonaktifkan Pengepul?',
      text: `Apakah Anda yakin ingin menonaktifkan pengepul "${row.nama_pengepul}"?`,
      confirmButtonText: 'Nonaktifkan',
      isDanger: true,
    });
    
    if (!result.isConfirmed) return;

    try { 
      const { error: err } = await supabase.from('pengepul').update({ status: 'nonaktif' }).eq('id', row.id);
      if (err) throw err;
      showToast('Pengepul dinonaktifkan.', 'success'); fetchData(); 
    }
    catch (err) { showToast(err.message, 'error'); }
  }

  const columns = [
    { header: 'Nama', render: (row) => <span className="font-semibold">{row.nama_pengepul}</span> },
    { header: 'Alamat', key: 'alamat' },
    { header: 'Kontak', key: 'kontak' },
    { header: 'Status', render: (row) => <StatusBadge status={row.status} /> },
    { header: 'Aksi', render: (row) => (
      <div className="flex items-center gap-2">
        <Button variant="secondary" size="sm" onClick={() => openEdit(row)}>Edit</Button>
        {row.status === 'aktif' && <Button variant="ghost" size="sm" onClick={() => handleNonaktifkan(row)}>Nonaktifkan</Button>}
      </div>
    )},
  ];

  if (loading) return <Loading message="Memuat data pengepul..." />;
  if (error) return <div className="text-center py-16"><p className="text-danger mb-4">{error}</p><Button variant="secondary" onClick={fetchData}>Coba Lagi</Button></div>;

  return (
    <div>
      <PageHeader title="Manajemen Pengepul" subtitle="Kelola data pihak pembeli sampah" actions={<Button icon="add" onClick={openAdd}>Tambah Pengepul</Button>} />
      <Card padding={false}><Table columns={columns} data={pengepul} emptyMessage="Belum ada pengepul" /></Card>

      {showForm && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/30" onClick={() => setShowForm(false)} />
          <div className="relative bg-surface rounded-2xl shadow-xl w-full max-w-lg max-h-[85vh] overflow-auto">
            <div className="flex items-center justify-between p-6 border-b border-outline-variant">
              <h3 className="font-headline text-headline-md text-on-surface">{editing ? 'Edit Pengepul' : 'Tambah Pengepul'}</h3>
              <button onClick={() => setShowForm(false)} className="p-1 hover:bg-surface-container-low rounded-lg"><span className="material-symbols-outlined text-on-surface-variant">close</span></button>
            </div>
            <form className="p-6 space-y-4" onSubmit={handleSave}>
              <Input label="Nama Pengepul" placeholder="Nama" value={form.nama_pengepul} onChange={(e) => setForm({ ...form, nama_pengepul: e.target.value })} required />
              <Input label="Alamat" placeholder="Alamat" value={form.alamat} onChange={(e) => setForm({ ...form, alamat: e.target.value })} />
              <Input label="Kontak" placeholder="No. telepon" value={form.kontak} onChange={(e) => setForm({ ...form, kontak: e.target.value })} />
              <Input label="Catatan" placeholder="Opsional" value={form.catatan} onChange={(e) => setForm({ ...form, catatan: e.target.value })} />
              <div className="flex gap-3 justify-end pt-4">
                <Button variant="outline" onClick={() => setShowForm(false)}>Batal</Button>
                <Button type="submit" icon="save" loading={saving}>{editing ? 'Simpan' : 'Tambah'}</Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
