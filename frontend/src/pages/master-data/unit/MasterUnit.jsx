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

export default function MasterUnit() {
  const { showToast } = useToastContext();
  const [units, setUnits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ nama_unit: '', banjar: '', alamat: '', penanggung_jawab: '', kontak: '' });

  useEffect(() => { fetchData(); }, []);

  async function fetchData() {
    setLoading(true); setError('');
    try { 
      const { data, error } = await supabase.from('units').select('*').order('created_at', { ascending: true });
      if (error) throw error;
      setUnits(data || []); 
    }
    catch (err) { setError(err.message); }
    finally { setLoading(false); }
  }

  function openAdd() { setEditing(null); setForm({ nama_unit: '', banjar: '', alamat: '', penanggung_jawab: '', kontak: '' }); setShowForm(true); }
  function openEdit(row) { setEditing(row); setForm({ nama_unit: row.nama_unit || '', banjar: row.banjar || '', alamat: row.alamat || '', penanggung_jawab: row.penanggung_jawab || '', kontak: row.kontak || '' }); setShowForm(true); }

  async function handleSave(e) {
    e.preventDefault(); setSaving(true);
    try {
      const payload = { ...form };
      if (editing) {
        const { error } = await supabase.from('units').update(payload).eq('id', editing.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('units').insert(payload);
        if (error) throw error;
      }
      showToast(editing ? 'Unit diperbarui.' : 'Unit ditambahkan.', 'success');
      setShowForm(false); fetchData();
    } catch (err) { showToast(err.message, 'error'); }
    finally { setSaving(false); }
  }

  async function handleNonaktifkan(row) {
    const result = await showConfirmDialog({
      title: 'Nonaktifkan Unit?',
      text: `Apakah Anda yakin ingin menonaktifkan unit "${row.nama_unit}"?`,
      confirmButtonText: 'Nonaktifkan',
      isDanger: true,
    });
    
    if (!result.isConfirmed) return;

    try { 
      const { error } = await supabase.from('units').update({ status: 'nonaktif' }).eq('id', row.id);
      if (error) throw error;
      showToast('Unit dinonaktifkan.', 'success'); fetchData(); 
    }
    catch (err) { showToast(err.message, 'error'); }
  }

  const columns = [
    { header: 'Kode', render: (row) => <span className="font-semibold text-primary-container">{row.id?.substring(0, 8)}</span> },
    { header: 'Nama Unit', render: (row) => <span className="font-semibold">{row.nama_unit}</span> },
    { header: 'Banjar', key: 'banjar' },
    { header: 'Status', render: (row) => <StatusBadge status={row.status} /> },
    {
      header: 'Aksi',
      render: (row) => (
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" onClick={() => openEdit(row)}>Edit</Button>
          {row.status === 'aktif' && <Button variant="ghost" size="sm" onClick={() => handleNonaktifkan(row)}>Nonaktifkan</Button>}
        </div>
      ),
    },
  ];

  if (loading) return <Loading message="Memuat data unit..." />;
  if (error) return <div className="text-center py-16"><p className="text-danger mb-4">{error}</p><Button variant="secondary" onClick={fetchData}>Coba Lagi</Button></div>;

  return (
    <div>
      <PageHeader
        title="Manajemen Unit"
        subtitle="Kelola unit bank sampah di seluruh banjar Desa Belega"
        actions={<Button icon="add" onClick={openAdd}>Tambah Unit</Button>}
      />

      <Card padding={false}>
        <Table columns={columns} data={units} emptyMessage="Belum ada unit" />
      </Card>

      {showForm && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/30" onClick={() => setShowForm(false)} />
          <div className="relative bg-surface rounded-2xl shadow-xl w-full max-w-lg max-h-[85vh] overflow-auto">
            <div className="flex items-center justify-between p-6 border-b border-outline-variant">
              <h3 className="font-headline text-headline-md text-on-surface">{editing ? 'Edit Unit' : 'Tambah Unit Baru'}</h3>
              <button onClick={() => setShowForm(false)} className="p-1 hover:bg-surface-container-low rounded-lg"><span className="material-symbols-outlined text-on-surface-variant">close</span></button>
            </div>
            <form className="p-6 space-y-4" onSubmit={handleSave}>
              <Input label="Nama Unit" placeholder="Masukkan nama unit" value={form.nama_unit} onChange={(e) => setForm({ ...form, nama_unit: e.target.value })} required />
              <Input label="Banjar" placeholder="Masukkan nama banjar" value={form.banjar} onChange={(e) => setForm({ ...form, banjar: e.target.value })} />
              <Input label="Alamat" placeholder="Masukkan alamat" value={form.alamat} onChange={(e) => setForm({ ...form, alamat: e.target.value })} />
              <Input label="Penanggung Jawab" placeholder="Nama penanggung jawab" value={form.penanggung_jawab} onChange={(e) => setForm({ ...form, penanggung_jawab: e.target.value })} />
              <Input label="Kontak" placeholder="Nomor telepon" value={form.kontak} onChange={(e) => setForm({ ...form, kontak: e.target.value })} />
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
