import { useState, useEffect } from 'react';
import Card from '../../../components/ui/Card.jsx';
import Button from '../../../components/ui/Button.jsx';
import Input from '../../../components/ui/Input.jsx';
import Select from '../../../components/ui/Select.jsx';
import StatusBadge from '../../../components/ui/StatusBadge.jsx';
import PageHeader from '../../../components/ui/PageHeader.jsx';
import Loading from '../../../components/ui/Loading.jsx';
import { useToastContext } from '../../../components/layout/DashboardLayout.jsx';
import { useAuth } from '../../../context/AuthContext.jsx';
import { supabase } from '../../../services/supabaseClient.js';
import { showConfirmDialog } from '../../../utils/sweetalert.js';

const katIcons = { Kertas: 'description', Plastik: 'water_drop', Logam: 'handyman' };

export default function MasterKategoriJenis() {
  const { showToast } = useToastContext();
  const { isSuperAdmin } = useAuth();

  const [kategori, setKategori] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [expanded, setExpanded] = useState({});

  // Modal state
  const [modal, setModal] = useState(null); // null | 'kategori' | 'jenis'
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ nama_kategori: '', deskripsi: '', nama_jenis: '', satuan: 'kg', kategori_id: '' });

  useEffect(() => { fetchData(); }, []);

  async function fetchData() {
    setLoading(true); setError('');
    try { 
      const { data, error } = await supabase.from('kategori_sampah').select('*, jenis_sampah(*)').order('nama_kategori');
      if (error) throw error;
      setKategori(data || []); 
    }
    catch (err) { setError(err.message); }
    finally { setLoading(false); }
  }

  // --- KATEGORI ---
  function openAddKategori() {
    setEditing(null); setForm({ nama_kategori: '', deskripsi: '' }); setModal('kategori');
  }
  function openEditKategori(kat) {
    setEditing(kat); setForm({ nama_kategori: kat.nama_kategori, deskripsi: kat.deskripsi || '' }); setModal('kategori');
  }
  async function saveKategori(e) {
    e.preventDefault(); setSaving(true);
    try {
      const payload = { nama_kategori: form.nama_kategori, deskripsi: form.deskripsi };
      if (editing) {
        const { error } = await supabase.from('kategori_sampah').update(payload).eq('id', editing.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('kategori_sampah').insert(payload);
        if (error) throw error;
      }
      showToast(editing ? 'Kategori diperbarui.' : 'Kategori ditambahkan.', 'success');
      setModal(null); fetchData();
    } catch (err) { showToast(err.message, 'error'); }
    finally { setSaving(false); }
  }
  async function nonaktifkanKategori(kat) {
    const result = await showConfirmDialog({
      title: 'Nonaktifkan Kategori?',
      text: `Apakah Anda yakin ingin menonaktifkan kategori "${kat.nama_kategori}"? Jenis sampah di dalamnya tidak akan terpengaruh.`,
      confirmButtonText: 'Nonaktifkan',
      isDanger: true,
    });
    
    if (!result.isConfirmed) return;

    try { 
      const { error } = await supabase.from('kategori_sampah').update({ status: 'nonaktif' }).eq('id', kat.id);
      if (error) throw error;
      showToast('Kategori dinonaktifkan.', 'success'); fetchData(); 
    }
    catch (err) { showToast(err.message, 'error'); }
  }

  // --- JENIS SAMPAH ---
  function openAddJenis(kategoriId) {
    setEditing(null); setForm({ nama_jenis: '', satuan: 'kg', kategori_id: kategoriId }); setModal('jenis');
  }
  function openEditJenis(jenis) {
    setEditing(jenis); setForm({ nama_jenis: jenis.nama_jenis, satuan: jenis.satuan, kategori_id: jenis.kategori_id }); setModal('jenis');
  }
  async function saveJenis(e) {
    e.preventDefault(); setSaving(true);
    try {
      const payload = { nama_jenis: form.nama_jenis, satuan: form.satuan, kategori_id: form.kategori_id };
      if (editing) {
        const { error } = await supabase.from('jenis_sampah').update(payload).eq('id', editing.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('jenis_sampah').insert(payload);
        if (error) throw error;
      }
      showToast(editing ? 'Jenis sampah diperbarui.' : 'Jenis sampah ditambahkan.', 'success');
      setModal(null); fetchData();
    } catch (err) { showToast(err.message, 'error'); }
    finally { setSaving(false); }
  }
  async function nonaktifkanJenis(jenis) {
    const result = await showConfirmDialog({
      title: 'Nonaktifkan Jenis Sampah?',
      text: `Apakah Anda yakin ingin menonaktifkan "${jenis.nama_jenis}"? Data transaksi historis tetap tersimpan.`,
      confirmButtonText: 'Nonaktifkan',
      isDanger: true,
    });
    
    if (!result.isConfirmed) return;

    try { 
      const { error } = await supabase.from('jenis_sampah').update({ status: 'nonaktif' }).eq('id', jenis.id);
      if (error) throw error;
      showToast('Jenis sampah dinonaktifkan.', 'success'); fetchData(); 
    }
    catch (err) { showToast(err.message, 'error'); }
  }

  if (loading) return <Loading message="Memuat data..." />;
  if (error) return <div className="text-center py-16"><p className="text-danger mb-4">{error}</p><Button variant="secondary" onClick={fetchData}>Coba Lagi</Button></div>;

  const totalJenis = kategori.reduce((s, k) => s + (k.jenis_sampah?.length || 0), 0);

  return (
    <div>
      <PageHeader
        title="Kategori & Jenis Sampah"
        subtitle={`${kategori.length} kategori, ${totalJenis} jenis sampah`}
        actions={isSuperAdmin && <Button icon="add" onClick={openAddKategori}>Tambah Kategori</Button>}
      />

      <div className="space-y-4">
        {kategori.map((kat) => (
          <Card key={kat.id} className="!p-0 overflow-hidden">
            <div onClick={() => setExpanded((prev) => ({ ...prev, [kat.id]: !prev[kat.id] }))}
              className="w-full flex items-center justify-between p-6 hover:bg-surface-container-low/50 transition-colors cursor-pointer" role="button" tabIndex={0} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setExpanded((prev) => ({ ...prev, [kat.id]: !prev[kat.id] })); } }}>
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-full bg-primary-light flex items-center justify-center text-primary-container">
                  <span className="material-symbols-outlined text-[22px]">{katIcons[kat.nama_kategori] || 'inventory_2'}</span>
                </div>
                <div className="text-left">
                  <h3 className="font-headline text-headline-md text-on-surface">{kat.nama_kategori}</h3>
                  <p className="text-label-sm text-on-surface-variant">{kat.jenis_sampah?.length || 0} jenis sampah</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {isSuperAdmin && (
                  <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                    <button onClick={() => openEditKategori(kat)} className="p-2 hover:bg-surface-container-high rounded-lg text-on-surface-variant" title="Edit"><span className="material-symbols-outlined text-[18px]">edit</span></button>
                    <button onClick={() => nonaktifkanKategori(kat)} className="p-2 hover:bg-error-container rounded-lg text-danger" title="Nonaktifkan"><span className="material-symbols-outlined text-[18px]">block</span></button>
                  </div>
                )}
                <span className={`material-symbols-outlined text-on-surface-variant transition-transform ${expanded[kat.id] ? 'rotate-180' : ''}`}>expand_more</span>
              </div>
            </div>

            {expanded[kat.id] && kat.jenis_sampah && (
              <div className="border-t border-outline-variant px-6 pb-6">
                {isSuperAdmin && (
                  <div className="mt-4 mb-3">
                    <Button variant="secondary" size="sm" icon="add" onClick={() => openAddJenis(kat.id)}>Tambah Jenis</Button>
                  </div>
                )}
                <table className="w-full">
                  <thead><tr className="border-b border-outline-variant bg-surface"><th className="text-left px-4 py-2 text-label-sm text-on-surface-variant">Nama Jenis</th><th className="text-left px-4 py-2 text-label-sm text-on-surface-variant">Satuan</th><th className="text-left px-4 py-2 text-label-sm text-on-surface-variant">Status</th>{isSuperAdmin && <th className="text-center px-4 py-2 text-label-sm text-on-surface-variant w-24">Aksi</th>}</tr></thead>
                  <tbody>
                    {kat.jenis_sampah.map((j) => (
                      <tr key={j.id} className="border-b border-outline-variant/50 hover:bg-surface transition-colors">
                        <td className="px-4 py-3 text-body-md font-semibold text-on-surface">{j.nama_jenis}</td>
                        <td className="px-4 py-3 text-body-md text-on-surface-variant">{j.satuan}</td>
                        <td className="px-4 py-3"><StatusBadge status={j.status || 'aktif'} /></td>
                        {isSuperAdmin && (
                          <td className="px-4 py-3 text-center">
                            <div className="flex items-center justify-center gap-1">
                              <button onClick={() => openEditJenis({ ...j, kategori_id: kat.id })} className="p-1.5 hover:bg-surface-container-high rounded-lg text-on-surface-variant" title="Edit"><span className="material-symbols-outlined text-[16px]">edit</span></button>
                              <button onClick={() => nonaktifkanJenis(j)} className="p-1.5 hover:bg-error-container rounded-lg text-danger" title="Nonaktifkan"><span className="material-symbols-outlined text-[16px]">block</span></button>
                            </div>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        ))}
      </div>

      {/* Modal: Kategori & Jenis */}
      {modal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/30" onClick={() => setModal(null)} />
          <div className="relative bg-surface rounded-2xl shadow-xl w-full max-w-lg max-h-[85vh] overflow-auto">
            <div className="flex items-center justify-between p-6 border-b border-outline-variant">
              <h3 className="font-headline text-headline-md text-on-surface">
                {modal === 'kategori' ? (editing ? 'Edit Kategori' : 'Tambah Kategori') : (editing ? 'Edit Jenis Sampah' : 'Tambah Jenis Sampah')}
              </h3>
              <button onClick={() => setModal(null)} className="p-1 hover:bg-surface-container-low rounded-lg"><span className="material-symbols-outlined text-on-surface-variant">close</span></button>
            </div>
            <form className="p-6 space-y-4" onSubmit={modal === 'kategori' ? saveKategori : saveJenis}>
              {modal === 'kategori' ? (
                <>
                  <Input label="Nama Kategori" placeholder="Masukkan nama kategori" value={form.nama_kategori} onChange={(e) => setForm({ ...form, nama_kategori: e.target.value })} required />
                  <Input label="Deskripsi (Opsional)" placeholder="Deskripsi singkat" value={form.deskripsi} onChange={(e) => setForm({ ...form, deskripsi: e.target.value })} />
                </>
              ) : (
                <>
                  <Select label="Kategori" value={form.kategori_id} onChange={(v) => setForm({ ...form, kategori_id: v })} options={kategori.filter((k) => k.status !== 'nonaktif').map((k) => ({ value: k.id, label: k.nama_kategori }))} required />
                  <Input label="Nama Jenis Sampah" placeholder="Masukkan nama" value={form.nama_jenis} onChange={(e) => setForm({ ...form, nama_jenis: e.target.value })} required />
                  <Select label="Satuan" value={form.satuan} onChange={(v) => setForm({ ...form, satuan: v })} options={[{ value: 'kg', label: 'Kilogram (kg)' }, { value: 'buah', label: 'Buah' }, { value: 'unit', label: 'Unit' }]} />
                </>
              )}
              <div className="flex gap-3 justify-end pt-4">
                <Button variant="outline" onClick={() => setModal(null)}>Batal</Button>
                <Button type="submit" icon="save" loading={saving}>{editing ? 'Simpan' : 'Tambah'}</Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
