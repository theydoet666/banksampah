import { useState, useEffect, useCallback } from 'react';
import Card from '../../components/ui/Card.jsx';
import Button from '../../components/ui/Button.jsx';
import Input from '../../components/ui/Input.jsx';
import StrukReceipt from '../../components/ui/StrukReceipt.jsx';
import PageHeader from '../../components/ui/PageHeader.jsx';
import Modal from '../../components/ui/Modal.jsx';
import Loading from '../../components/ui/Loading.jsx';
import { useToastContext } from '../../components/layout/DashboardLayout.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useUnits } from '../../context/UnitContext.jsx';
import { supabase } from '../../services/supabaseClient.js';
import { formatCurrency, formatDate } from '../../utils/helpers.js';

export default function AntrianApproval() {
  const { showToast } = useToastContext();
  const { user } = useAuth();
  const { selectedUnit } = useUnits();

  const [antrian, setAntrian] = useState([]);
  const [loading, setLoading] = useState(true);

  const [selectedItem, setSelectedItem] = useState(null);
  const [showApprove, setShowApprove] = useState(false);
  const [showReject, setShowReject] = useState(false);
  const [alasanTolak, setAlasanTolak] = useState('');
  const [saving, setSaving] = useState(false);
  const [lastReceipt, setLastReceipt] = useState(null);

  const fetchAntrian = useCallback(async () => {
    try {
      let query = supabase.from('pengajuan_penarikan').select(`
        id,
        kode_pengajuan,
        jumlah,
        metode,
        tanggal_pengajuan,
        status,
        unit_id,
        diajukan_oleh_user:users!diajukan_oleh(nama),
        nasabah_unit (
          saldo_saat_ini,
          nasabah (nama, no_hp)
        ),
        units (nama_unit)
      `).eq('status', 'menunggu_persetujuan');

      if (selectedUnit) {
        query = query.eq('unit_id', selectedUnit);
      }

      const { data, error } = await query;
      if (error) throw error;

      const items = (data || []).map(function (p) {
        return {
          _id: p.id,
          id: p.kode_pengajuan || p.id,
          nasabah: p.nasabah_unit?.nasabah?.nama || '-',
          no_hp: p.nasabah_unit?.nasabah?.no_hp || '',
          unit_id: p.unit_id,
          unit_name: p.units?.nama_unit || '-',
          saldo: p.nasabah_unit?.saldo_saat_ini || 0,
          jumlah: p.jumlah,
          metode: p.metode,
          diajukan_oleh: p.diajukan_oleh_user?.nama || '-',
          tanggal: p.tanggal_pengajuan,
          status: p.status,
        };
      });
      setAntrian(items);
    } catch (err) {
      showToast('Gagal memuat antrian: ' + err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast, selectedUnit]);

  useEffect(() => { fetchAntrian(); }, [fetchAntrian]);

  // Realtime badge updates? We will just update list directly for now
  useEffect(() => {
    const channel = supabase.channel('pengajuan-channel')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'pengajuan_penarikan' }, () => {
        fetchAntrian();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchAntrian]);

  async function handleApprove() {
    if (!selectedItem) return;
    setSaving(true);
    try {
      const payload = {
        pengajuan_id: selectedItem._id,
        status: 'disetujui',
        diproses_oleh: user?.id
      };
      
      const { data: rpcData, error: rpcError } = await supabase.rpc('proses_approval_penarikan', { payload });
      if (rpcError) throw rpcError;
      if (!rpcData.success) throw new Error(rpcData.message || 'Gagal menyetujui');

      showToast('Pengajuan ' + selectedItem.id + ' berhasil disetujui! Saldo nasabah telah dikurangi.', 'success');

      setLastReceipt({
        kode_pengajuan: selectedItem.id,
        tanggal: new Date().toISOString(),
        unit_name: selectedItem.unit_name,
        user_name: user?.nama || '-',
        counterpart_name: selectedItem.nasabah,
        counterpart_phone: selectedItem.no_hp || '',
        counterpart_detail: '',
        jumlah: selectedItem.jumlah,
        metode: selectedItem.metode,
        saldo_sebelum: selectedItem.saldo,
        saldo_sesudah: Math.max(0, selectedItem.saldo - selectedItem.jumlah),
        catatan: '',
      });

      setShowApprove(false);
      setSelectedItem(null);
    } catch (err) {
      showToast('Gagal menyetujui: ' + err.message, 'error');
    } finally {
      setSaving(false);
    }
  }

  async function handleReject() {
    if (!alasanTolak.trim() || !selectedItem) return;
    setSaving(true);
    try {
      const payload = {
        pengajuan_id: selectedItem._id,
        status: 'ditolak',
        diproses_oleh: user?.id,
        alasan_penolakan: alasanTolak.trim()
      };
      
      const { data: rpcData, error: rpcError } = await supabase.rpc('proses_approval_penarikan', { payload });
      if (rpcError) throw rpcError;
      if (!rpcData.success) throw new Error(rpcData.message || 'Gagal menolak');

      showToast('Pengajuan ' + selectedItem.id + ' ditolak. Alasan telah dicatat.', 'warning');
      setShowReject(false);
      setAlasanTolak('');
      setSelectedItem(null);
      setLoading(true);
      fetchAntrian();
    } catch (err) {
      showToast('Gagal menolak: ' + err.message, 'error');
    } finally {
      setSaving(false);
    }
  }

  if (loading && antrian.length === 0) return <Loading message="Memuat antrian approval..." />;

  return (
    <div>
      <PageHeader
        title="Antrian Approval Penarikan Saldo"
        subtitle={`${antrian.length} pengajuan menunggu persetujuan dari seluruh unit`}
      />

      {antrian.length === 0 && (
        <Card><p className="text-center text-on-surface-variant py-8">Tidak ada pengajuan yang menunggu persetujuan.</p></Card>
      )}

      {antrian.length > 0 && (
        <>
          <div className="hidden lg:block">
            <Card padding={false}>
              <table className="w-full">
                <thead>
                  <tr className="border-b border-outline-variant bg-surface">
                    <th className="text-left px-4 py-3 text-label-sm text-on-surface-variant">Kode</th>
                    <th className="text-left px-4 py-3 text-label-sm text-on-surface-variant">Nasabah</th>
                    <th className="text-left px-4 py-3 text-label-sm text-on-surface-variant">Unit</th>
                    <th className="text-right px-4 py-3 text-label-sm text-on-surface-variant">Saldo</th>
                    <th className="text-right px-4 py-3 text-label-sm text-on-surface-variant">Jumlah</th>
                    <th className="text-left px-4 py-3 text-label-sm text-on-surface-variant">Diajukan Oleh</th>
                    <th className="text-left px-4 py-3 text-label-sm text-on-surface-variant">Tanggal</th>
                    <th className="text-center px-4 py-3 text-label-sm text-on-surface-variant">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {antrian.map((item) => (
                    <tr key={item.id} className="border-b border-outline-variant/50 hover:bg-surface">
                      <td className="px-4 py-3 text-body-md font-semibold text-primary-container">{item.id}</td>
                      <td className="px-4 py-3 text-body-md font-semibold text-on-surface">{item.nasabah}</td>
                      <td className="px-4 py-3 text-body-md text-on-surface-variant">{item.unit_name}</td>
                      <td className="px-4 py-3 text-right text-body-md text-on-surface">{formatCurrency(item.saldo)}</td>
                      <td className="px-4 py-3 text-right text-body-md font-semibold text-warning">{formatCurrency(item.jumlah)}</td>
                      <td className="px-4 py-3 text-body-md text-on-surface-variant">{item.diajukan_oleh}</td>
                      <td className="px-4 py-3 text-body-md text-on-surface-variant">{formatDate(item.tanggal)}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-center gap-2">
                          <Button variant="success" size="sm" icon="check" disabled={saving} onClick={() => { setSelectedItem(item); setShowApprove(true); }}>
                            Setujui
                          </Button>
                          <Button variant="destructive" size="sm" icon="close" disabled={saving} onClick={() => { setSelectedItem(item); setAlasanTolak(''); setShowReject(true); }}>
                            Tolak
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
          </div>

          <div className="lg:hidden space-y-3">
            {antrian.map((item) => (
               <Card key={item.id}>
                <div className="flex justify-between items-start mb-3">
                  <div>
                    <p className="font-body-md font-semibold text-on-surface">{item.nasabah}</p>
                    <p className="text-label-sm text-on-surface-variant">
                      {item.unit_name} &middot; {item.id}
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3 mb-4 p-3 bg-surface-bright rounded-lg">
                  <div>
                    <p className="text-label-sm text-on-surface-variant">Saldo</p>
                    <p className="text-body-md font-semibold text-on-surface">{formatCurrency(item.saldo)}</p>
                  </div>
                  <div>
                    <p className="text-label-sm text-on-surface-variant">Jumlah</p>
                    <p className="text-body-md font-semibold text-warning">{formatCurrency(item.jumlah)}</p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button variant="success" size="sm" icon="check" fullWidth disabled={saving} onClick={() => { setSelectedItem(item); setShowApprove(true); }}>
                    Setujui
                  </Button>
                  <Button variant="destructive" size="sm" icon="close" fullWidth disabled={saving} onClick={() => { setSelectedItem(item); setAlasanTolak(''); setShowReject(true); }}>
                    Tolak
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        </>
      )}

      <Modal open={showApprove} onClose={() => setShowApprove(false)} title="Setujui Pengajuan?">
        {selectedItem && (
          <div className="space-y-4">
            <div className="p-4 bg-surface rounded-lg border border-outline-variant space-y-2">
              <div className="flex justify-between text-body-md">
                <span className="text-on-surface-variant">Nasabah</span>
                <span className="font-semibold">{selectedItem.nasabah}</span>
              </div>
              <div className="flex justify-between text-body-md">
                <span className="text-on-surface-variant">Unit</span>
                <span>{selectedItem.unit_name}</span>
              </div>
              <div className="flex justify-between text-body-md">
                <span className="text-on-surface-variant">Jumlah</span>
                <span className="font-semibold text-warning">{formatCurrency(selectedItem.jumlah)}</span>
              </div>
              <div className="flex justify-between text-body-md pt-2 border-t border-outline-variant">
                <span className="text-on-surface-variant">Sisa Saldo</span>
                <span className="font-semibold text-success">{formatCurrency(selectedItem.saldo - selectedItem.jumlah)}</span>
              </div>
            </div>
            <div className="flex gap-3 justify-end pt-4">
              <Button variant="outline" onClick={() => setShowApprove(false)}>Batal</Button>
              <Button variant="success" icon="check_circle" disabled={saving} loading={saving} onClick={handleApprove}>Ya, Setujui</Button>
            </div>
          </div>
        )}
      </Modal>

      <Modal open={showReject} onClose={() => setShowReject(false)} title="Tolak Pengajuan?">
        {selectedItem && (
          <div className="space-y-4">
            <div className="p-4 bg-surface rounded-lg border border-outline-variant space-y-2">
              <div className="flex justify-between text-body-md">
                <span className="text-on-surface-variant">Nasabah</span>
                <span className="font-semibold">{selectedItem.nasabah}</span>
              </div>
              <div className="flex justify-between text-body-md">
                <span className="text-on-surface-variant">Jumlah</span>
                <span className="font-semibold">{formatCurrency(selectedItem.jumlah)}</span>
              </div>
            </div>
            <Input
              label="Alasan Penolakan (Wajib)"
              placeholder="Masukkan alasan penolakan..."
              value={alasanTolak}
              onChange={(e) => setAlasanTolak(e.target.value)}
              required
            />
            <div className="flex gap-3 justify-end pt-4">
              <Button variant="outline" onClick={() => { setShowReject(false); setAlasanTolak(''); }}>Batal</Button>
              <Button variant="destructive" icon="block" disabled={!alasanTolak.trim() || saving} loading={saving} onClick={handleReject}>
                Ya, Tolak
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {lastReceipt && (
        <StrukReceipt
          open={true}
          type="penarikan"
          data={lastReceipt}
          onClose={() => {
            setLastReceipt(null);
            setLoading(true);
            fetchAntrian();
          }}
        />
      )}
    </div>
  );
}
