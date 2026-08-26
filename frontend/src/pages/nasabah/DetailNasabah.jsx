import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Loading from '../../components/ui/Loading.jsx';
import Button from '../../components/ui/Button.jsx';
import StatusBadge from '../../components/ui/StatusBadge.jsx';
import { supabase } from '../../services/supabaseClient.js';
import { formatCurrency, formatDate, formatDateTime } from '../../utils/helpers.js';
import { fetchSystemSettings, applyReportHeader } from '../../utils/pdfHelper.js';
import { showConfirmDialog } from '../../utils/sweetalert.js';
import { useToastContext } from '../../components/layout/DashboardLayout.jsx';

export default function DetailNasabah() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToastContext();

  const [nasabah, setNasabah] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeUnit, setActiveUnit] = useState(0);

  const [showEditForm, setShowEditForm] = useState(false);
  const [editForm, setEditForm] = useState({ nama: '', alamat: '', no_hp: '', nik: '' });
  const [savingEdit, setSavingEdit] = useState(false);

  useEffect(() => {
    fetchDetail();
  }, [id]);

  async function fetchDetail() {
    setLoading(true);
    setError('');
    try {
      // Fetch nasabah
      const { data: nData, error: nError } = await supabase.from('nasabah').select('*').eq('id', id).single();
      if (nError) throw nError;

      // Fetch units and mutasi
      const { data: nuData, error: nuError } = await supabase.from('nasabah_unit').select(`
        id,
        kode_nasabah_unit,
        saldo_saat_ini,
        tanggal_daftar,
        units(nama_unit),
        mutasi_saldo(*)
      `).eq('nasabah_id', id);
      
      if (nuError) throw nuError;

      const formatted = {
        ...nData,
        units: (nuData || []).map(nu => {
          const mutasi = (nu.mutasi_saldo || []).sort((a, b) => new Date(b.tanggal) - new Date(a.tanggal));
          return {
            id: nu.id,
            kode_nasabah_unit: nu.kode_nasabah_unit,
            unit_name: nu.units?.nama_unit,
            saldo: nu.saldo_saat_ini,
            tanggal_daftar: nu.tanggal_daftar,
            mutasi: mutasi
          };
        })
      };

      setNasabah(formatted);
      setActiveUnit(0);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleUpdateProfile(e) {
    e.preventDefault();
    setSavingEdit(true);
    try {
      const { error } = await supabase
        .from('nasabah')
        .update({
          nama: editForm.nama,
          alamat: editForm.alamat,
          no_hp: editForm.no_hp,
          nik: editForm.nik,
        })
        .eq('id', id);

      if (error) throw error;
      
      showToast('Profil nasabah berhasil diperbarui.', 'success');
      setShowEditForm(false);
      fetchDetail();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSavingEdit(false);
    }
  }

  async function toggleStatus() {
    const isDeactivating = nasabah.status === 'aktif' || !nasabah.status;
    const actionText = isDeactivating ? 'Menonaktifkan' : 'Mengaktifkan';
    
    const result = await showConfirmDialog({
      title: `${actionText} Nasabah?`,
      text: `Apakah Anda yakin ingin ${actionText.toLowerCase()} nasabah "${nasabah.nama}"?`,
      confirmButtonText: isDeactivating ? 'Nonaktifkan' : 'Aktifkan',
      isDanger: isDeactivating,
    });

    if (!result.isConfirmed) return;

    try {
      const { error } = await supabase
        .from('nasabah')
        .update({ status: isDeactivating ? 'nonaktif' : 'aktif' })
        .eq('id', id);

      if (error) throw error;
      showToast(`Nasabah berhasil di${isDeactivating ? 'nonaktifkan' : 'aktifkan'}.`, 'success');
      fetchDetail();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  if (loading) return <Loading message="Memuat detail nasabah..." />;
  if (error) return (
    <div className="text-center py-16">
      <p className="text-danger mb-4">{error}</p>
      <button onClick={fetchDetail} className="px-4 py-2.5 border border-outline-variant rounded-xl text-on-surface-variant hover:bg-surface-container-low transition-colors text-label-sm font-label-sm">Coba Lagi</button>
    </div>
  );
  if (!nasabah) return null;

  const unit = nasabah.units && nasabah.units[activeUnit];

  const jenisMutasiLabel = {
    kredit_setoran: 'Setoran Sampah',
    debit_penarikan: 'Penarikan Saldo',
    penyesuaian: 'Penyesuaian',
  };

  async function handlePrintPDF() {
    try {
      const { jsPDF } = await import('jspdf');
      const autoTable = (await import('jspdf-autotable')).default;
      const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      const settings = await fetchSystemSettings();

      const startY = applyReportHeader(doc, {
        title: 'Laporan Rekening & Detail Nasabah',
        subtitle: `Nasabah: ${nasabah.nama || '-'}`,
        settings: settings,
      });

      const infoRows = [
        ['Nama Nasabah', nasabah.nama || '-'],
        ['No. Telepon / HP', nasabah.no_hp || '-'],
        ['NIK', nasabah.nik || '-'],
        ['Alamat', nasabah.alamat || '-'],
        ['Tanggal Terdaftar', nasabah.tanggal_daftar_pertama ? formatDate(nasabah.tanggal_daftar_pertama) : '-'],
        ['Status Nasabah', 'Aktif'],
      ];

      autoTable(doc, {
        body: infoRows,
        startY: startY + 2,
        theme: 'plain',
        columnStyles: { 0: { cellWidth: 45, fontStyle: 'bold', textColor: [0, 96, 56] }, 1: { cellWidth: 130 } },
        styles: { fontSize: 9.5, cellPadding: 2.5 },
        margin: { left: 14, right: 14 },
      });

      let y = (doc.lastAutoTable && doc.lastAutoTable.finalY) || (startY + 30);

      if (unit) {
        y += 8;
        doc.setFontSize(11);
        doc.setFont(undefined, 'bold');
        doc.setTextColor(24, 43, 30);
        doc.text('Unit Terdaftar: ' + (unit.unit_name || '-'), 14, y);
        y += 5;
        doc.setFontSize(8.5);
        doc.setFont(undefined, 'normal');
        doc.setTextColor(80, 85, 80);
        doc.text('Kode Nasabah Unit: ' + (unit.kode_nasabah_unit || '-') + '  |  Tgl Daftar: ' + (unit.tanggal_daftar ? formatDate(unit.tanggal_daftar) : '-'), 14, y);
        y += 5;
        doc.setFont(undefined, 'bold');
        doc.setTextColor(0, 100, 60);
        doc.text('Saldo Tersedia Saat Ini: ' + formatCurrency(unit.saldo), 14, y);
        y += 3;

        autoTable(doc, {
          head: [['Tanggal', 'Jenis Mutasi', 'Referensi', 'Jumlah', 'Saldo Akhir']],
          body: (unit.mutasi || []).map((m) => [
            formatDateTime(m.tanggal),
            jenisMutasiLabel[m.jenis_mutasi] || m.jenis_mutasi,
            m.referensi_id ? m.referensi_id.substring(0, 8) + '...' : '-',
            (m.jenis_mutasi === 'debit_penarikan' ? '-' : '+') + formatCurrency(Math.abs(m.jumlah)),
            formatCurrency(m.saldo_akhir),
          ]),
          startY: y + 2,
          headStyles: { fillColor: [0, 96, 56], textColor: 255, fontStyle: 'bold' },
          alternateRowStyles: { fillColor: [245, 247, 250] },
          styles: { fontSize: 8, cellPadding: 2.5 },
          margin: { left: 14, right: 14 },
        });
      } else {
        y += 8;
        doc.setFontSize(9.5);
        doc.setTextColor(120, 125, 120);
        doc.text('Belum terdaftar di unit mana pun.', 14, y);
      }

      doc.save('detail_nasabah_' + (nasabah.nama || 'nasabah').replace(/\s+/g, '_') + '.pdf');
      showToast('PDF berhasil diunduh.', 'success');
    } catch (err) {
      console.error('Gagal membuat PDF:', err);
      showToast('Gagal membuat PDF: ' + err.message, 'error');
    }
  }

  return (
    <div>
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <div>
          <h1 className="text-headline-lg font-headline text-on-surface">{nasabah.nama}</h1>
          <p className="text-body-md text-on-surface-variant mt-1">ID: {nasabah.id}</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" icon="picture_as_pdf" onClick={handlePrintPDF}>Cetak PDF</Button>
          <button
            onClick={() => navigate('/nasabah')}
            className="flex items-center gap-2 px-4 py-2.5 border border-outline-variant rounded-xl text-on-surface-variant hover:bg-surface-container-low transition-colors text-label-sm font-label-sm"
          >
            <span className="material-symbols-outlined text-[16px]">arrow_back</span>
            Kembali
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-surface-container-lowest rounded-xl border border-outline-variant p-6">
          <h3 className="font-headline text-headline-md text-on-surface mb-4">Informasi Nasabah</h3>
          <div className="space-y-3">
            <div>
              <p className="text-label-sm text-on-surface-variant">Nama</p>
              <p className="text-body-md text-on-surface font-semibold">{nasabah.nama}</p>
            </div>
            <div>
              <p className="text-label-sm text-on-surface-variant">No. HP</p>
              <p className="text-body-md text-on-surface">{nasabah.no_hp || '-'}</p>
            </div>
            <div>
              <p className="text-label-sm text-on-surface-variant">NIK</p>
              <p className="text-body-md text-on-surface">{nasabah.nik || '-'}</p>
            </div>
            <div>
              <p className="text-label-sm text-on-surface-variant">Alamat</p>
              <p className="text-body-md text-on-surface">{nasabah.alamat || '-'}</p>
            </div>
            <div>
              <p className="text-label-sm text-on-surface-variant">Tanggal Daftar</p>
              <p className="text-body-md text-on-surface">{nasabah.tanggal_daftar_pertama ? formatDate(nasabah.tanggal_daftar_pertama) : '-'}</p>
            </div>
            <div>
              <p className="text-label-sm text-on-surface-variant mb-1">Status</p>
              <StatusBadge status={nasabah.status || 'aktif'} />
            </div>
            <div className="pt-4 space-y-2">
              <Button
                variant="outline"
                size="sm"
                icon="edit"
                className="w-full"
                onClick={() => {
                  setEditForm({
                    nama: nasabah.nama,
                    alamat: nasabah.alamat || '',
                    no_hp: nasabah.no_hp || '',
                    nik: nasabah.nik || '',
                  });
                  setShowEditForm(true);
                }}
              >
                Edit Profil
              </Button>
              {nasabah.status !== 'nonaktif' ? (
                <Button
                  variant="outline"
                  size="sm"
                  icon="block"
                  className="w-full !border-danger !text-danger hover:!bg-danger/5"
                  onClick={toggleStatus}
                >
                  Nonaktifkan Nasabah
                </Button>
              ) : (
                <Button
                  variant="outline"
                  size="sm"
                  icon="check_circle"
                  className="w-full !border-success !text-success hover:!bg-success/5"
                  onClick={toggleStatus}
                >
                  Aktifkan Nasabah
                </Button>
              )}
            </div>
          </div>
        </div>

        <div className="lg:col-span-2">
          {nasabah.units && nasabah.units.length > 1 && (
            <div className="bg-surface-container-low rounded-xl p-1 flex mb-6">
              {nasabah.units.map((u, i) => (
                <button
                  key={u.id}
                  onClick={() => setActiveUnit(i)}
                  className={`flex-1 py-3 px-4 rounded-lg font-body-md font-semibold transition-all ${
                    activeUnit === i
                      ? 'bg-surface-container-lowest text-primary shadow-sm'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  {u.unit_name}
                </button>
              ))}
            </div>
          )}

          {unit ? (
            <div className="bg-surface-container-lowest rounded-xl border border-outline-variant overflow-hidden">
              <div className="p-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-outline-variant">
                <div>
                  <h3 className="font-headline text-headline-md text-on-surface">{unit.unit_name}</h3>
                  <p className="text-label-sm text-on-surface-variant mt-1">
                    Kode: {unit.kode_nasabah_unit} &middot; Daftar: {unit.tanggal_daftar ? formatDate(unit.tanggal_daftar) : '-'}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-label-sm text-on-surface-variant">Saldo Tersedia</p>
                  <p className="font-headline text-display-currency text-on-surface">{formatCurrency(unit.saldo)}</p>
                  <button
                    onClick={() => navigate('/penarikan', { state: { nasabahUnitId: unit.id } })}
                    className="mt-2 inline-flex items-center gap-1.5 px-4 py-2 bg-primary-light text-primary rounded-lg text-label-sm font-semibold hover:bg-primary-light/70 transition-colors"
                  >
                    <span className="material-symbols-outlined text-[16px]">account_balance_wallet</span>
                    Ajukan Tarik Saldo
                  </button>
                </div>
              </div>

              <div className="p-6">
                <h4 className="font-headline text-headline-md text-on-surface mb-4">Riwayat Mutasi Saldo</h4>

                {unit.mutasi && unit.mutasi.length === 0 ? (
                  <p className="text-center py-8 text-on-surface-variant">Belum ada mutasi saldo.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b border-outline-variant bg-surface-container-low">
                          <th className="text-left px-4 py-3 text-label-sm text-on-surface-variant">Tanggal</th>
                          <th className="text-left px-4 py-3 text-label-sm text-on-surface-variant">Jenis</th>
                          <th className="text-left px-4 py-3 text-label-sm text-on-surface-variant">Referensi</th>
                          <th className="text-right px-4 py-3 text-label-sm text-on-surface-variant">Jumlah</th>
                          <th className="text-right px-4 py-3 text-label-sm text-on-surface-variant">Saldo Akhir</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-outline-variant/50">
                        {unit.mutasi.map((m) => (
                          <tr key={m.id} className="hover:bg-surface transition-colors">
                            <td className="px-4 py-3 text-body-md">{formatDateTime(m.tanggal)}</td>
                            <td className="px-4 py-3">
                              <span className={`inline-flex items-center gap-1 text-label-sm font-semibold ${
                                m.jenis_mutasi === 'debit_penarikan' ? 'text-danger' : 'text-success'
                              }`}>
                                <span className="material-symbols-outlined text-[14px]">
                                  {m.jenis_mutasi === 'debit_penarikan' ? 'arrow_upward' : 'arrow_downward'}
                                </span>
                                {jenisMutasiLabel[m.jenis_mutasi] || m.jenis_mutasi}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-body-md text-on-surface-variant">{m.referensi_id?.substring(0,8)}...</td>
                            <td className={`px-4 py-3 text-right text-body-md font-semibold ${
                              m.jenis_mutasi === 'debit_penarikan' ? 'text-danger' : 'text-success'
                            }`}>
                              {m.jenis_mutasi === 'debit_penarikan' ? '-' : '+'}{formatCurrency(Math.abs(m.jumlah))}
                            </td>
                            <td className="px-4 py-3 text-right text-body-md text-on-surface">{formatCurrency(m.saldo_akhir)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="bg-surface-container-lowest rounded-xl border border-outline-variant p-6 text-center">
              <p className="text-on-surface-variant">Belum terdaftar di unit mana pun.</p>
            </div>
          )}
        </div>
      </div>

      {/* Modal Edit Nasabah */}
      {showEditForm && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/30" onClick={() => setShowEditForm(false)} />
          <div className="relative bg-surface rounded-2xl shadow-xl w-full max-w-lg max-h-[85vh] overflow-auto">
            <div className="flex items-center justify-between p-6 border-b border-outline-variant">
              <h3 className="font-headline text-headline-md text-on-surface">Edit Profil Nasabah</h3>
              <button onClick={() => setShowEditForm(false)} className="p-1 hover:bg-surface-container-low rounded-lg"><span className="material-symbols-outlined text-on-surface-variant">close</span></button>
            </div>
            <form className="p-6 space-y-4" onSubmit={handleUpdateProfile}>
              <div>
                <label className="block font-label-sm text-label-sm text-on-surface-variant mb-1.5">Nama Lengkap</label>
                <input type="text" placeholder="Masukkan nama nasabah" required value={editForm.nama} onChange={(e) => setEditForm({ ...editForm, nama: e.target.value })}
                  className="w-full px-4 py-3 bg-background border border-outline-variant rounded-xl font-body-md text-body-md text-on-surface focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent" />
              </div>

              <div>
                <label className="block font-label-sm text-label-sm text-on-surface-variant mb-1.5">Alamat</label>
                <input type="text" placeholder="Masukkan alamat" value={editForm.alamat} onChange={(e) => setEditForm({ ...editForm, alamat: e.target.value })}
                  className="w-full px-4 py-3 bg-background border border-outline-variant rounded-xl font-body-md text-body-md text-on-surface focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent" />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-label-sm text-label-sm text-on-surface-variant mb-1.5">No. HP</label>
                  <input type="tel" placeholder="0812-3456-7890" value={editForm.no_hp} onChange={(e) => setEditForm({ ...editForm, no_hp: e.target.value })}
                    className="w-full px-4 py-3 bg-background border border-outline-variant rounded-xl font-body-md text-body-md text-on-surface focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent" />
                </div>
                <div>
                  <label className="block font-label-sm text-label-sm text-on-surface-variant mb-1.5">NIK (Opsional)</label>
                  <input type="text" placeholder="Masukkan NIK" value={editForm.nik} onChange={(e) => setEditForm({ ...editForm, nik: e.target.value })}
                    className="w-full px-4 py-3 bg-background border border-outline-variant rounded-xl font-body-md text-body-md text-on-surface focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent" />
                </div>
              </div>

              <div className="flex gap-3 justify-end pt-2">
                <button type="button" onClick={() => setShowEditForm(false)} className="px-4 py-2.5 border border-outline-variant rounded-xl text-on-surface-variant hover:bg-surface-container-low transition-colors text-label-sm font-label-sm">Batal</button>
                <button type="submit" disabled={savingEdit} className="px-4 py-2.5 bg-primary-container text-on-primary rounded-xl hover:bg-primary transition-colors text-label-sm font-label-sm flex items-center gap-2 shadow-sm disabled:opacity-60">
                  {savingEdit ? (
                    <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg>
                  ) : (
                    <span className="material-symbols-outlined text-[16px]">save</span>
                  )}
                  Simpan Perubahan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
