import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { useUnits } from '../../context/UnitContext.jsx';
import { supabase } from '../../services/supabaseClient.js';
import { formatCurrency } from '../../utils/helpers.js';
import Card from '../../components/ui/Card.jsx';
import Table from '../../components/ui/Table.jsx';
import Loading from '../../components/ui/Loading.jsx';
import { useToastContext } from '../../components/layout/DashboardLayout.jsx';
import UnitSelector from '../../components/ui/UnitSelector.jsx';
import StatusBadge from '../../components/ui/StatusBadge.jsx';

export default function DaftarNasabah() {
  const { user, isPetugas } = useAuth();
  const { showToast } = useToastContext();
  const navigate = useNavigate();
  const { selectedUnit: filterUnit } = useUnits();

  const [nasabah, setNasabah] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ nama: '', alamat: '', no_hp: '', nik: '', saldo_awal: '' });

  useEffect(() => {
    fetchNasabah();
  }, [filterUnit]);

  async function fetchNasabah() {
    setLoading(true);
    setError('');
    try {
      let query = supabase.from('nasabah').select(`
        *,
        nasabah_unit!inner(
          id,
          unit_id,
          saldo_saat_ini,
          kode_nasabah_unit,
          units(nama_unit)
        )
      `).order('nama', { ascending: true });

      if (filterUnit) {
        query = query.eq('nasabah_unit.unit_id', filterUnit);
      }

      const { data, error } = await query;
      if (error) throw error;

      // Group and map data to match UI expected format
      const formattedData = data.map(n => {
        const units = n.nasabah_unit.map(nu => ({
          id: nu.id,
          unit_id: nu.unit_id,
          unit_name: nu.units?.nama_unit,
          saldo: nu.saldo_saat_ini
        }));
        const total_saldo = units.reduce((sum, u) => sum + Number(u.saldo), 0);
        return {
          ...n,
          initials: n.nama.substring(0, 2).toUpperCase(),
          total_saldo,
          multiUnit: units.length > 1,
          units
        };
      });
      setNasabah(formattedData);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  const filtered = nasabah.filter(
    (n) => n.nama.toLowerCase().includes(search.toLowerCase()) ||
      (n.no_hp && n.no_hp.includes(search)) ||
      n.id.toLowerCase().includes(search.toLowerCase()),
  );

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const unitIdToSave = isPetugas ? user?.unit_id : filterUnit;
      if (!unitIdToSave) throw new Error("Silakan pilih unit terlebih dahulu.");

      // Check existing nasabah by no_hp
      let nasabahId = null;
      if (form.no_hp) {
        const { data: existing, error: findError } = await supabase.from('nasabah').select('id').eq('no_hp', form.no_hp).maybeSingle();
        if (findError) throw findError;
        if (existing) nasabahId = existing.id;
      }

      if (!nasabahId) {
        // Insert new nasabah
        const { data: newNasabah, error: insertError } = await supabase.from('nasabah').insert({
          nama: form.nama,
          alamat: form.alamat,
          no_hp: form.no_hp,
          nik: form.nik,
        }).select().single();
        if (insertError) throw insertError;
        nasabahId = newNasabah.id;
      }

      // Generate kode_nasabah_unit (e.g. NU-{timestamp})
      const kode = 'NU-' + Math.floor(Date.now() / 1000) + '-' + Math.floor(Math.random() * 1000);

      // Insert to nasabah_unit
      const { data: nuData, error: nuError } = await supabase.from('nasabah_unit').insert({
        nasabah_id: nasabahId,
        unit_id: unitIdToSave,
        kode_nasabah_unit: kode,
        saldo_saat_ini: form.saldo_awal ? parseFloat(form.saldo_awal) : 0,
      }).select().single();

      if (nuError) {
        if (nuError.code === '23505') throw new Error("Nasabah dengan no HP ini sudah terdaftar di unit tersebut.");
        throw nuError;
      }

      if (nuData && form.saldo_awal && parseFloat(form.saldo_awal) > 0) {
        const { error: mutasiError } = await supabase.from('mutasi_saldo').insert({
          nasabah_unit_id: nuData.id,
          jenis_mutasi: 'penyesuaian',
          jumlah: parseFloat(form.saldo_awal),
          saldo_akhir: parseFloat(form.saldo_awal),
          referensi_tabel: 'saldo_awal',
        });
        if (mutasiError) throw mutasiError;
      }

      showToast('Nasabah berhasil didaftarkan.', 'success');
      setShowForm(false);
      setForm({ nama: '', alamat: '', no_hp: '', nik: '', saldo_awal: '' });
      fetchNasabah();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <Loading message="Memuat data nasabah..." />;
  if (error) return (
    <div className="text-center py-16">
      <p className="text-danger mb-4">{error}</p>
      <button onClick={fetchNasabah} className="px-4 py-2.5 border border-outline-variant rounded-xl text-on-surface-variant hover:bg-surface-container-low transition-colors text-label-sm font-label-sm">Coba Lagi</button>
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div className="relative w-full md:w-96">
          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant text-[20px]">search</span>
          <input
            type="text"
            placeholder="Cari nama, no HP, atau kode..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-surface border border-outline-variant rounded-xl text-body-md font-body-md text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-shadow"
          />
        </div>
        <div className="flex items-center gap-3 w-full md:w-auto">
          {!isPetugas && (
            <UnitSelector className="w-full md:w-48" />
          )}
          <button
            onClick={() => { setForm({ nama: '', alamat: '', no_hp: '', nik: '', saldo_awal: '' }); setShowForm(true); }}
            className="flex-1 md:flex-none flex items-center justify-center gap-2 px-4 py-2.5 bg-primary-container text-on-primary rounded-xl hover:bg-primary transition-colors text-label-sm font-label-sm shadow-sm whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-[16px]">person_add</span>
            Tambah Nasabah
          </button>
        </div>
      </div>

      {isPetugas && (
        <div className="p-3 bg-primary-light/50 rounded-xl border border-primary-light text-label-sm text-primary flex items-center gap-2">
          <span className="material-symbols-outlined text-[16px]">info</span>
          Menampilkan nasabah di <strong>{user?.unit_name || 'unit Anda'}</strong> saja.
        </div>
      )}

      <Card padding={false}>
        <Table columns={[
          { header: 'Nama Nasabah', render: function (row) { return (
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-primary-light text-primary flex items-center justify-center font-semibold text-sm flex-shrink-0">
                {row.initials}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-semibold">{row.nama}</span>
                  {row.multiUnit && (
                    <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold bg-warning/10 text-warning border border-warning/20">
                      {row.units.length} Unit
                    </span>
                  )}
                </div>
                <div className="text-label-sm text-on-surface-variant truncate max-w-[150px]" title={row.id}>{row.id.substring(0, 8)}...</div>
              </div>
            </div>
          ); }},
          { header: 'No. HP', render: function (row) { return row.no_hp || '-'; } },
          { header: 'Unit Terdaftar', render: function (row) { return (
            <div className="flex flex-wrap gap-1">
              {row.units.map(function (u, i) { return (
                <span key={i} className="inline-flex items-center px-2 py-1 rounded-full bg-surface-container-high text-on-surface text-xs font-medium">
                  {u.unit_name}
                </span>
              ); })}
            </div>
          ); } },
           { header: 'Total Saldo', render: function (row) { return (
            <span className={'font-headline text-[16px] leading-tight font-bold ' + (row.total_saldo === 0 ? 'text-on-surface-variant' : 'text-tertiary-container')}>
              {formatCurrency(row.total_saldo)}
            </span>
          ); } },
          { header: 'Status', render: function (row) { return (
            <StatusBadge status={row.status || 'aktif'} />
          ); } },
        ]} data={filtered} onRowClick={function (row) { navigate('/nasabah/' + row.id); }} emptyMessage={search ? 'Tidak ada nasabah ditemukan.' : 'Belum ada nasabah terdaftar.'} pageSize={20} />
      </Card>

      {/* Modal Tambah Nasabah */}
      {showForm && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/30" onClick={() => setShowForm(false)} />
          <div className="relative bg-surface rounded-2xl shadow-xl w-full max-w-lg max-h-[85vh] overflow-auto">
            <div className="flex items-center justify-between p-6 border-b border-outline-variant">
              <h3 className="font-headline text-headline-md text-on-surface">Tambah Nasabah Baru</h3>
              <button onClick={() => setShowForm(false)} className="p-1 hover:bg-surface-container-low rounded-lg">
                <span className="material-symbols-outlined text-on-surface-variant">close</span>
              </button>
            </div>

            <form className="p-6 space-y-4" onSubmit={handleSave}>
              {isPetugas && (
                <div className="p-3 bg-primary-light/30 rounded-xl text-label-sm text-primary">
                  Nasabah akan didaftarkan di <strong>{user?.unit_name}</strong>
                </div>
              )}

              {!isPetugas && !filterUnit && (
                <div className="p-3 bg-warning/10 rounded-xl border border-warning/20 text-label-sm text-warning">
                  Pilih unit tujuan terlebih dahulu di filter atas.
                </div>
              )}

              <div>
                <label className="block font-label-sm text-label-sm text-on-surface-variant mb-1.5">Nama Lengkap</label>
                <input type="text" placeholder="Masukkan nama nasabah" required value={form.nama} onChange={(e) => setForm({ ...form, nama: e.target.value })}
                  className="w-full px-4 py-3 bg-background border border-outline-variant rounded-xl font-body-md text-body-md text-on-surface focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent" />
              </div>

              <div>
                <label className="block font-label-sm text-label-sm text-on-surface-variant mb-1.5">Alamat</label>
                <input type="text" placeholder="Masukkan alamat" value={form.alamat} onChange={(e) => setForm({ ...form, alamat: e.target.value })}
                  className="w-full px-4 py-3 bg-background border border-outline-variant rounded-xl font-body-md text-body-md text-on-surface focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent" />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-label-sm text-label-sm text-on-surface-variant mb-1.5">No. HP</label>
                  <input type="tel" placeholder="0812-3456-7890" value={form.no_hp} onChange={(e) => setForm({ ...form, no_hp: e.target.value })}
                    className="w-full px-4 py-3 bg-background border border-outline-variant rounded-xl font-body-md text-body-md text-on-surface focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent" />
                </div>
                <div>
                  <label className="block font-label-sm text-label-sm text-on-surface-variant mb-1.5">NIK (Opsional)</label>
                  <input type="text" placeholder="Masukkan NIK" value={form.nik} onChange={(e) => setForm({ ...form, nik: e.target.value })}
                    className="w-full px-4 py-3 bg-background border border-outline-variant rounded-xl font-body-md text-body-md text-on-surface focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent" />
                </div>
              </div>

              {!isPetugas && (
                <div>
                  <label className="block font-label-sm text-label-sm text-on-surface-variant mb-1.5">Saldo Awal (Rp)</label>
                  <input type="number" placeholder="Masukkan saldo awal (opsional)" value={form.saldo_awal} onChange={(e) => setForm({ ...form, saldo_awal: e.target.value })}
                    className="w-full px-4 py-3 bg-background border border-outline-variant rounded-xl font-body-md text-body-md text-on-surface focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent" />
                </div>
              )}

              <div className="flex gap-3 justify-end pt-2">
                <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2.5 border border-outline-variant rounded-xl text-on-surface-variant hover:bg-surface-container-low transition-colors text-label-sm font-label-sm">Batal</button>
                <button type="submit" disabled={saving || (!isPetugas && !filterUnit)} className="px-4 py-2.5 bg-primary-container text-on-primary rounded-xl hover:bg-primary transition-colors text-label-sm font-label-sm flex items-center gap-2 shadow-sm disabled:opacity-60">
                  {saving ? (
                    <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg>
                  ) : (
                    <span className="material-symbols-outlined text-[16px]">person_add</span>
                  )}
                  Simpan Nasabah
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
