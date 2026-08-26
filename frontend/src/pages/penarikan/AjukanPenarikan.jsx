import { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import Card from '../../components/ui/Card.jsx';
import Button from '../../components/ui/Button.jsx';
import Input from '../../components/ui/Input.jsx';
import Select from '../../components/ui/Select.jsx';
import PageHeader from '../../components/ui/PageHeader.jsx';
import Modal from '../../components/ui/Modal.jsx';
import Loading from '../../components/ui/Loading.jsx';
import { useToastContext } from '../../components/layout/DashboardLayout.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { supabase } from '../../services/supabaseClient.js';
import { formatCurrency } from '../../utils/helpers.js';

export default function AjukanPenarikan() {
  const { showToast } = useToastContext();
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const preSelectedId = location.state?.nasabahUnitId;

  const [nasabahList, setNasabahList] = useState([]);
  const [loading, setLoading] = useState(true);

  const [selectedNasabahUnit, setSelectedNasabahUnit] = useState(preSelectedId || '');
  const [jumlah, setJumlah] = useState('');
  const [metode, setMetode] = useState('tunai');
  const [catatan, setCatatan] = useState('');
  const [showConfirm, setShowConfirm] = useState(false);
  const [saving, setSaving] = useState(false);

  const nasabahUnit = nasabahList.find((n) => n.nasabahUnitId === selectedNasabahUnit);
  const saldo = nasabahUnit?.saldo || 0;
  const overLimit = parseFloat(jumlah) > saldo;

  const isValid = selectedNasabahUnit && parseFloat(jumlah) > 0 && !overLimit;

  useEffect(() => {
    fetchNasabah();
  }, []);

  async function fetchNasabah() {
    try {
      let query = supabase.from('nasabah_unit').select(`
        id,
        kode_nasabah_unit,
        saldo_saat_ini,
        unit_id,
        nasabah (nama),
        units (nama_unit)
      `);
      
      const { data, error } = await query;
      if (error) throw error;

      const flat = (data || []).map((u) => ({
        nasabahUnitId: u.id,
        nasabah: u.nasabah?.nama,
        unitName: u.units?.nama_unit,
        unit_id: u.unit_id,
        kode: u.kode_nasabah_unit,
        saldo: u.saldo_saat_ini,
      }));
      setNasabahList(flat);
    } catch (err) {
      showToast('Gagal memuat data nasabah: ' + err.message, 'error');
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit() {
    setShowConfirm(false);
    setSaving(true);
    try {
      const kode = 'P-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6);
      const { error } = await supabase.from('pengajuan_penarikan').insert({
        kode_pengajuan: kode,
        nasabah_unit_id: nasabahUnit.nasabahUnitId,
        unit_id: nasabahUnit.unit_id,
        diajukan_oleh: user?.id,
        jumlah: parseFloat(jumlah),
        metode: metode,
        tanggal_pengajuan: new Date().toISOString(),
        status: 'menunggu_persetujuan'
      });
      
      if (error) throw error;
      
      showToast('Pengajuan penarikan saldo berhasil dibuat! Menunggu persetujuan Operator/Manager.', 'success');
      navigate('/penarikan/status');
    } catch (err) {
      showToast('Gagal mengajukan penarikan: ' + err.message, 'error');
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <Loading message="Memuat data nasabah..." />;

  return (
    <div>
      <PageHeader
        title="Ajukan Penarikan Saldo"
        subtitle="Buat pengajuan penarikan saldo untuk nasabah. Saldo baru berkurang setelah disetujui Operator/Manager."
      />

      <div className="max-w-2xl">
        <Card>
          <form className="space-y-6" onSubmit={(e) => { e.preventDefault(); if (isValid) setShowConfirm(true); }}>
            <Select
              label="Pilih Nasabah & Unit"
              placeholder="Cari nasabah..."
              options={nasabahList.map((n) => ({
                value: n.nasabahUnitId,
                label: `${n.nasabah} - ${n.unitName} (Saldo: ${formatCurrency(n.saldo)})`,
              }))}
              value={selectedNasabahUnit}
              onChange={setSelectedNasabahUnit}
            />

            {nasabahUnit && (
              <div className="p-4 bg-primary-light rounded-lg border border-primary-container/20">
                <div className="flex justify-between items-center">
                  <div>
                    <p className="text-label-sm text-on-surface-variant">Saldo Tersedia</p>
                    <p className="text-display-currency font-headline text-primary-container">{formatCurrency(saldo)}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-label-sm text-on-surface-variant">Nasabah</p>
                    <p className="text-body-md font-semibold text-on-surface">{nasabahUnit.nasabah}</p>
                    <p className="text-label-sm text-on-surface-variant">{nasabahUnit.unitName}</p>
                  </div>
                </div>
              </div>
            )}

            <Input
              label="Jumlah Penarikan (Rp)"
              placeholder="Masukkan jumlah"
              icon="payments"
              inputMode="numeric"
              value={jumlah}
              onChange={(e) => setJumlah(e.target.value)}
              error={overLimit ? 'Jumlah melebihi saldo tersedia!' : ''}
              hint={jumlah && !overLimit ? `Sisa saldo setelah penarikan: ${formatCurrency(saldo - parseFloat(jumlah))}` : ''}
            />

            <Select
              label="Metode Penarikan"
              options={[
                { value: 'tunai', label: 'Tunai' },
                { value: 'transfer', label: 'Transfer' },
              ]}
              value={metode}
              onChange={setMetode}
            />

            <Input
              label="Catatan (Opsional)"
              placeholder="Catatan tambahan..."
              value={catatan}
              onChange={(e) => setCatatan(e.target.value)}
            />

            <div className="flex gap-3 justify-end pt-4">
              <Button variant="outline" onClick={() => navigate('/nasabah')}>Batal</Button>
              <Button
                variant="primary"
                icon="send"
                disabled={!isValid || saving}
                loading={saving}
                onClick={() => setShowConfirm(true)}
              >
                Ajukan Penarikan
              </Button>
            </div>
          </form>
        </Card>
      </div>

      <Modal open={showConfirm} onClose={() => setShowConfirm(false)} title="Konfirmasi Pengajuan">
        <div className="space-y-4">
          <p className="text-body-md text-on-surface">
            Ajukan penarikan saldo sebesar <strong>{formatCurrency(parseFloat(jumlah) || 0)}</strong> untuk{' '}
            <strong>{nasabahUnit?.nasabah}</strong>?
          </p>
          <div className="p-4 bg-warning/5 rounded-lg border border-warning/20">
            <p className="text-label-sm text-warning flex items-center gap-2">
              <span className="material-symbols-outlined text-[16px]">info</span>
              Pengajuan ini akan diteruskan ke Operator/Manager untuk disetujui. Saldo belum berubah sampai disetujui.
            </p>
          </div>
          <div className="flex gap-3 justify-end pt-4">
            <Button variant="outline" onClick={() => setShowConfirm(false)}>Batal</Button>
            <Button variant="primary" icon="send" disabled={saving} onClick={handleSubmit}>Ya, Ajukan</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
