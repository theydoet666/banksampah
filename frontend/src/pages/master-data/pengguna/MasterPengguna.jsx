import { useState, useEffect } from 'react';
import Card from '../../../components/ui/Card.jsx';
import Button from '../../../components/ui/Button.jsx';
import Input from '../../../components/ui/Input.jsx';
import Select from '../../../components/ui/Select.jsx';
import Table from '../../../components/ui/Table.jsx';
import StatusBadge from '../../../components/ui/StatusBadge.jsx';
import PageHeader from '../../../components/ui/PageHeader.jsx';
import Loading from '../../../components/ui/Loading.jsx';
import { useToastContext } from '../../../components/layout/DashboardLayout.jsx';
import { supabase } from '../../../services/supabaseClient.js';
import { showConfirmDialog } from '../../../utils/sweetalert.js';

const roleLabels = { super_admin: 'Super Admin', petugas: 'Petugas', operator: 'Operator/Manager' };

export default function MasterPengguna() {
  const { showToast } = useToastContext();

  const [users, setUsers] = useState([]);
  const [units, setUnits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);

  // Add User State
  const [showAddModal, setShowAddModal] = useState(false);
  const [addForm, setAddForm] = useState({
    nama: '',
    email: '',
    password: '',
    role: 'petugas',
    unit_id: '',
    no_hp: '',
    must_change_password: true,
  });
  const [showAddPassword, setShowAddPassword] = useState(false);
  const [adding, setAdding] = useState(false);

  // Edit Form state
  const [form, setForm] = useState({ nama: '', role: '', unit_id: '', must_change_password: true });

  useEffect(() => {
    fetchUsers();
    fetchUnits();
  }, []);

  function openAdd() {
    setAddForm({
      nama: '',
      email: '',
      password: 'password123',
      role: 'petugas',
      unit_id: units[0]?.id || '',
      no_hp: '',
      must_change_password: true,
    });
    setShowAddPassword(false);
    setShowAddModal(true);
  }

  async function handleCreateUser(e) {
    e.preventDefault();
    if (!addForm.nama || !addForm.email || !addForm.password) {
      showToast('Harap lengkapi nama, email, dan kata sandi.', 'error');
      return;
    }
    if (addForm.role === 'petugas' && !addForm.unit_id) {
      showToast('Petugas wajib memilih Unit penugasan.', 'error');
      return;
    }
    setAdding(true);
    try {
      const payload = {
        nama: addForm.nama.trim(),
        email: addForm.email.trim(),
        password: addForm.password,
        role: addForm.role,
        unit_id: addForm.role === 'petugas' ? addForm.unit_id : null,
        no_hp: addForm.no_hp.trim() || null,
        must_change_password: addForm.must_change_password,
      };

      const { data: resData, error: resErr } = await supabase.rpc('admin_tambah_pengguna', { payload });
      if (resErr) throw resErr;
      if (!resData?.success) {
        throw new Error(resData?.message || 'Gagal menambahkan pengguna');
      }

      showToast(resData.message || 'Pengguna baru berhasil ditambahkan!', 'success');
      setShowAddModal(false);
      fetchUsers();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setAdding(false);
    }
  }

  async function fetchUnits() {
    const { data } = await supabase.from('units').select('id, nama_unit').order('nama_unit');
    if (data) setUnits(data);
  }

  async function fetchUsers() {
    setLoading(true);
    setError('');
    try {
      const { data, error: err } = await supabase
        .from('users')
        .select('*, units(nama_unit)')
        .order('nama', { ascending: true });
        
      if (err) throw err;
      
      const mapped = (data || []).map(u => ({
        ...u,
        unit_name: u.units?.nama_unit
      }));
      setUsers(mapped);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function openEdit(user) {
    setEditing(user);
    setForm({
      nama: user.nama,
      role: user.role,
      unit_id: user.unit_id || '',
      must_change_password: user.must_change_password ?? true,
    });
    setShowForm(true);
  }

  async function handleSave(e) {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      const payload = { ...form };
      if (payload.role !== 'petugas') payload.unit_id = null; // reset if not petugas
      
      const { error: err } = await supabase
        .from('users')
        .update(payload)
        .eq('id', editing.id);
        
      if (err) throw err;
      
      showToast('Profil pengguna berhasil diperbarui.', 'success');
      setShowForm(false);
      fetchUsers();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  }

  async function handleResetPasswordFlag(user) {
    const result = await showConfirmDialog({
      title: 'Wajibkan Ganti Password?',
      text: `Apakah Anda ingin mewajibkan "${user.nama}" untuk mengganti kata sandi saat login berikutnya?`,
      confirmButtonText: 'Ya, Wajibkan',
      isDanger: false,
    });
    
    if (!result.isConfirmed) return;

    try {
      const { error: err } = await supabase
        .from('users')
        .update({ must_change_password: true })
        .eq('id', user.id);
      if (err) throw err;
      showToast('Status password sementara berhasil diaktifkan untuk ' + user.nama, 'success');
      fetchUsers();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function handleNonaktifkan(user) {
    const result = await showConfirmDialog({
      title: 'Nonaktifkan Pengguna?',
      text: `Apakah Anda yakin ingin menonaktifkan pengguna "${user.nama}"?`,
      confirmButtonText: 'Nonaktifkan',
      isDanger: true,
    });
    
    if (!result.isConfirmed) return;

    try {
      const { error: err } = await supabase.from('users').update({ status: 'nonaktif' }).eq('id', user.id);
      if (err) throw err;
      showToast('User berhasil dinonaktifkan.', 'success');
      fetchUsers();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  const columns = [
    {
      header: 'Nama',
      render: (row) => (
        <div>
          <span className="font-semibold text-on-surface">{row.nama}</span>
        </div>
      ),
    },
    { header: 'Role', render: (row) => roleLabels[row.role] || row.role },
    {
      header: 'Unit',
      render: (row) => (
        <span className={row.role === 'petugas' ? '' : 'text-on-surface-variant italic'}>
          {row.role === 'petugas' ? (row.unit_name || row.unit_id || '-') : 'Semua Unit'}
        </span>
      ),
    },
    {
      header: 'Keamanan Password',
      render: (row) => (
        row.must_change_password ? (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
            <span className="material-symbols-outlined text-[14px]">warning</span>
            Password Sementara
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
            <span className="material-symbols-outlined text-[14px]">verified_user</span>
            Password Pribadi
          </span>
        )
      ),
    },
    { header: 'Status', render: (row) => <StatusBadge status={row.status} /> },
    {
      header: 'Aksi',
      render: (row) => (
        <div className="flex items-center gap-1.5">
          <Button variant="secondary" size="sm" onClick={() => openEdit(row)}>Edit</Button>
          {!row.must_change_password && row.status === 'aktif' && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleResetPasswordFlag(row)}
              title="Wajibkan ganti password saat login"
            >
              <span className="material-symbols-outlined text-[16px] text-amber-600">lock_reset</span>
            </Button>
          )}
          {row.status === 'aktif' && (
            <Button variant="ghost" size="sm" onClick={() => handleNonaktifkan(row)}>
              <span className="material-symbols-outlined text-[16px] text-danger">block</span>
            </Button>
          )}
        </div>
      ),
    },
  ];

  if (loading) return <Loading message="Memuat data pengguna..." />;
  if (error) return (
    <div className="text-center py-16">
      <p className="text-danger mb-4">{error}</p>
      <Button variant="secondary" onClick={fetchUsers}>Coba Lagi</Button>
    </div>
  );

  return (
    <div>
      <PageHeader
        title="Manajemen Pengguna"
        subtitle={`${users.length} akun terdaftar di sistem`}
        actions={
          <Button variant="primary" icon="person_add" onClick={openAdd}>
            Tambah Pengguna
          </Button>
        }
      />

      <div className="hidden lg:block">
        <Card padding={false}>
          <Table columns={columns} data={users} emptyMessage="Tidak ada data pengguna" pageSize={10} />
        </Card>
      </div>

      <div className="lg:hidden space-y-3">
        {users.map((u) => (
          <Card key={u.id}>
            <div className="flex justify-between items-start mb-3">
              <div>
                <p className="font-body-md font-semibold text-on-surface">{u.nama}</p>
              </div>
              <StatusBadge status={u.status} />
            </div>
            <div className="flex justify-between items-center text-label-sm text-on-surface-variant mb-2">
              <span>{roleLabels[u.role]}</span>
              <span>{u.role === 'petugas' ? (u.unit_name || '-') : 'Semua Unit'}</span>
            </div>
            <div className="mb-3">
              {u.must_change_password ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-500/10 text-amber-600 border border-amber-500/20">
                  <span className="material-symbols-outlined text-[14px]">warning</span>
                  Password Sementara
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-emerald-500/10 text-emerald-600 border border-emerald-500/20">
                  <span className="material-symbols-outlined text-[14px]">verified_user</span>
                  Password Pribadi
                </span>
              )}
            </div>
            <div className="flex gap-2 pt-3 border-t border-outline-variant/50">
              <Button variant="secondary" size="sm" onClick={() => openEdit(u)}>Edit</Button>
              {!u.must_change_password && u.status === 'aktif' && (
                <Button variant="outline" size="sm" onClick={() => handleResetPasswordFlag(u)}>
                  Reset Password Flag
                </Button>
              )}
              {u.status === 'aktif' && (
                <Button variant="ghost" size="sm" onClick={() => handleNonaktifkan(u)}>Nonaktifkan</Button>
              )}
            </div>
          </Card>
        ))}
      </div>

      {/* Modal Edit */}
      {showForm && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/30" onClick={() => setShowForm(false)} />
          <div className="relative bg-surface rounded-2xl shadow-xl w-full max-w-lg max-h-[85vh] overflow-auto border border-outline-variant">
            <div className="flex items-center justify-between p-6 border-b border-outline-variant">
              <h3 className="font-headline text-headline-md text-on-surface">
                Edit Profil Pengguna
              </h3>
              <button onClick={() => setShowForm(false)} className="p-1 hover:bg-surface-container-low rounded-lg">
                <span className="material-symbols-outlined text-on-surface-variant">close</span>
              </button>
            </div>

            <form className="p-6 space-y-4" onSubmit={handleSave}>
              <Input
                label="Nama Lengkap"
                placeholder="Masukkan nama pengguna"
                value={form.nama}
                onChange={(e) => setForm({ ...form, nama: e.target.value })}
                required
              />

              <Select
                label="Role"
                placeholder="Pilih role"
                value={form.role}
                onChange={(v) => setForm({ ...form, role: v, unit_id: '' })}
                options={[
                  { value: 'super_admin', label: 'Super Admin — Akses penuh ke seluruh sistem' },
                  { value: 'operator', label: 'Operator/Manager — Transaksi jual & approval' },
                  { value: 'petugas', label: 'Petugas — Input transaksi beli & ajukan penarikan' },
                ]}
              />

              {form.role === 'petugas' && (
                <Select
                  label="Unit (wajib untuk Petugas)"
                  placeholder="Pilih unit"
                  value={form.unit_id}
                  onChange={(v) => setForm({ ...form, unit_id: v })}
                  options={units.map((u) => ({ value: u.id, label: u.nama_unit }))}
                />
              )}

              <div className="pt-2 border-t border-outline-variant/60">
                <label className="flex items-start gap-3 p-3 bg-surface-container-low rounded-xl cursor-pointer hover:bg-surface-container transition-colors">
                  <input
                    type="checkbox"
                    checked={form.must_change_password}
                    onChange={(e) => setForm({ ...form, must_change_password: e.target.checked })}
                    className="mt-0.5 w-4 h-4 text-primary rounded border-outline-variant focus:ring-primary"
                  />
                  <div>
                    <p className="text-body-md font-semibold text-on-surface leading-tight">
                      Wajib Ganti Password (Password Sementara)
                    </p>
                    <p className="text-label-sm text-on-surface-variant mt-0.5">
                      Jika dicentang, pengguna akan melihat banner dan diminta mengganti password saat login.
                    </p>
                  </div>
                </label>
              </div>

              <div className="flex gap-3 justify-end pt-4">
                <Button variant="outline" onClick={() => setShowForm(false)}>Batal</Button>
                <Button type="submit" icon="save" loading={saving}>
                  Simpan Perubahan
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Tambah Pengguna Baru */}
      {showAddModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/30" onClick={() => setShowAddModal(false)} />
          <div className="relative bg-surface rounded-2xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-auto border border-outline-variant">
            <div className="flex items-center justify-between p-6 border-b border-outline-variant">
              <div>
                <h3 className="font-headline text-headline-md text-on-surface">
                  Tambah Pengguna Baru
                </h3>
                <p className="text-label-sm text-on-surface-variant mt-0.5">
                  Buat akun login & profil untuk Petugas, Operator, atau Admin baru.
                </p>
              </div>
              <button onClick={() => setShowAddModal(false)} className="p-1 hover:bg-surface-container-low rounded-lg">
                <span className="material-symbols-outlined text-on-surface-variant">close</span>
              </button>
            </div>

            <form className="p-6 space-y-4" onSubmit={handleCreateUser}>
              <Input
                label="Nama Lengkap"
                placeholder="Masukkan nama lengkap"
                value={addForm.nama}
                onChange={(e) => setAddForm({ ...addForm, nama: e.target.value })}
                required
              />

              <Input
                label="Email Login"
                type="email"
                placeholder="contoh: petugas.pasdalem@example.com"
                value={addForm.email}
                onChange={(e) => setAddForm({ ...addForm, email: e.target.value })}
                required
              />

              <div>
                <label className="font-label-sm text-label-sm text-on-surface-variant block mb-1">
                  Kata Sandi Sementara <span className="text-danger">*</span>
                </label>
                <div className="relative">
                  <input
                    type={showAddPassword ? 'text' : 'password'}
                    placeholder="Minimal 6 karakter"
                    value={addForm.password}
                    onChange={(e) => setAddForm({ ...addForm, password: e.target.value })}
                    required
                    minLength={6}
                    className="w-full px-4 py-2.5 rounded-xl border border-outline-variant bg-surface text-on-surface focus:outline-none focus:border-primary text-body-md pr-11"
                  />
                  <button
                    type="button"
                    onClick={() => setShowAddPassword(!showAddPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-on-surface p-1"
                  >
                    <span className="material-symbols-outlined text-[18px]">
                      {showAddPassword ? 'visibility_off' : 'visibility'}
                    </span>
                  </button>
                </div>
                <p className="text-label-xs text-on-surface-variant mt-1">
                  Default: <code className="bg-surface-container px-1 py-0.5 rounded text-primary">password123</code> (bisa diganti).
                </p>
              </div>

              <Select
                label="Role Pengguna"
                placeholder="Pilih role"
                value={addForm.role}
                onChange={(v) => setAddForm({ ...addForm, role: v, unit_id: v === 'petugas' ? (units[0]?.id || '') : '' })}
                options={[
                  { value: 'petugas', label: 'Petugas — Input transaksi beli & ajukan penarikan unit' },
                  { value: 'operator', label: 'Operator/Manager — Transaksi jual & approval penarikan' },
                  { value: 'super_admin', label: 'Super Admin — Akses penuh ke seluruh sistem' },
                ]}
              />

              {addForm.role === 'petugas' && (
                <Select
                  label="Penugasan Unit (Wajib untuk Petugas)"
                  placeholder="Pilih unit tempat bertugas"
                  value={addForm.unit_id}
                  onChange={(v) => setAddForm({ ...addForm, unit_id: v })}
                  options={units.map((u) => ({ value: u.id, label: u.nama_unit }))}
                />
              )}

              <Input
                label="Nomor WhatsApp / HP (Opsional)"
                placeholder="081234567890"
                inputMode="tel"
                value={addForm.no_hp}
                onChange={(e) => setAddForm({ ...addForm, no_hp: e.target.value })}
              />

              <div className="pt-2 border-t border-outline-variant/60">
                <label className="flex items-start gap-3 p-3 bg-surface-container-low rounded-xl cursor-pointer hover:bg-surface-container transition-colors">
                  <input
                    type="checkbox"
                    checked={addForm.must_change_password}
                    onChange={(e) => setAddForm({ ...addForm, must_change_password: e.target.checked })}
                    className="mt-0.5 w-4 h-4 text-primary rounded border-outline-variant focus:ring-primary"
                  />
                  <div>
                    <p className="text-body-md font-semibold text-on-surface leading-tight">
                      Wajibkan Ganti Password saat Login Pertama
                    </p>
                    <p className="text-label-sm text-on-surface-variant mt-0.5">
                      Direkomendasikan agar pengguna segera membuat kata sandi pribadi saat pertama kali masuk.
                    </p>
                  </div>
                </label>
              </div>

              <div className="flex gap-3 justify-end pt-4">
                <Button variant="outline" onClick={() => setShowAddModal(false)}>Batal</Button>
                <Button type="submit" icon="person_add" loading={adding}>
                  Tambah Pengguna
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
