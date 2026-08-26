import { useState, useEffect } from 'react';
import Card from '../../components/ui/Card.jsx';
import Button from '../../components/ui/Button.jsx';
import Input from '../../components/ui/Input.jsx';
import Select from '../../components/ui/Select.jsx';
import StrukReceipt from '../../components/ui/StrukReceipt.jsx';
import UnitSelector from '../../components/ui/UnitSelector.jsx';
import PageHeader from '../../components/ui/PageHeader.jsx';
import Loading from '../../components/ui/Loading.jsx';
import { useToastContext } from '../../components/layout/DashboardLayout.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useUnits } from '../../context/UnitContext.jsx';
import { supabase } from '../../services/supabaseClient.js';
import { formatCurrency } from '../../utils/helpers.js';

export default function TransaksiJual() {
  const { showToast } = useToastContext();
  const { user } = useAuth();
  const { units } = useUnits();

  const [stokData, setStokData] = useState([]);
  const [pengepulList, setPengepulList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [selectedUnit, setSelectedUnit] = useState('');
  const [selectedPengepul, setSelectedPengepul] = useState('');
  const [items, setItems] = useState([{ jenisId: '', berat: '', hargaSatuan: 0, subtotal: 0 }]);
  const [catatan, setCatatan] = useState('');
  const [showConfirm, setShowConfirm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [lastReceipt, setLastReceipt] = useState(null);

  useEffect(() => { fetchPengepul(); }, []);

  useEffect(() => {
    if (selectedUnit) fetchStok(selectedUnit);
  }, [selectedUnit]);

  async function fetchPengepul() {
    try {
      const { data, error: err } = await supabase.from('pengepul').select('*').eq('status', 'aktif');
      if (err) throw err;
      setPengepulList(data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function fetchStok(unitId) {
    try {
      const [stokRes, hargaJualRes] = await Promise.all([
        supabase.from('stok_sampah').select('*, jenis_sampah(nama_jenis, satuan)').eq('unit_id', unitId),
        supabase.from('harga_jual').select('*').order('tanggal_berlaku', { ascending: false })
      ]);

      if (stokRes.error) throw stokRes.error;
      if (hargaJualRes.error) throw hargaJualRes.error;

      const mergedStok = (stokRes.data || []).map(s => {
        const hj = (hargaJualRes.data || []).find(h => h.jenis_sampah_id === s.jenis_sampah_id);
        return {
          ...s,
          nama_jenis: s.jenis_sampah?.nama_jenis,
          satuan: s.jenis_sampah?.satuan,
          stok: s.berat_tersedia,
          harga_jual: hj ? hj.harga_satuan : 0
        };
      });

      setStokData(mergedStok);
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  const stokOptions = stokData.map((s) => ({
    value: s.jenis_sampah_id,
    label: `${s.nama_jenis} — Stok: ${s.stok} ${s.satuan} (${formatCurrency(s.harga_jual)}/${s.satuan})`,
  }));

  const totalBerat = items.reduce((s, i) => s + (parseFloat(i.berat) || 0), 0);
  const totalNilai = items.reduce((s, i) => s + i.subtotal, 0);

  function updateItem(idx, field, value) {
    const newItems = [...items];
    newItems[idx][field] = value;
    if (field === 'jenisId') {
      const s = stokData.find((x) => x.jenis_sampah_id === value);
      newItems[idx].hargaSatuan = s?.harga_jual || 0;
      newItems[idx].stokTersedia = s?.stok || 0;
      newItems[idx].satuan = s?.satuan || 'kg';
      const berat = parseFloat(newItems[idx].berat) || 0;
      newItems[idx].subtotal = berat * (s?.harga_jual || 0);
    }
    if (field === 'berat') {
      newItems[idx].subtotal = (parseFloat(value) || 0) * (newItems[idx].hargaSatuan || 0);
    }
    setItems(newItems);
  }

  function addItem() { setItems([...items, { jenisId: '', berat: '', hargaSatuan: 0, subtotal: 0 }]); }
  function removeItem(idx) { if (items.length > 1) setItems(items.filter((_, i) => i !== idx)); }

  async function handleSubmit() {
    setShowConfirm(false); setSaving(true);
    try {
      const kode = 'TRJ-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6);
      const payload = {
        kode_transaksi: kode,
        pengepul_id: selectedPengepul,
        unit_id: selectedUnit,
        operator_id: user?.id,
        tanggal_transaksi: new Date().toISOString(),
        items: items.map((i) => ({ 
          jenis_sampah_id: i.jenisId, 
          berat_kg: parseFloat(i.berat),
          harga_satuan: parseFloat(i.hargaSatuan),
          subtotal: parseFloat(i.subtotal)
        })),
        catatan: catatan || '',
      };
      
      const { data: rpcData, error: rpcError } = await supabase.rpc('simpan_transaksi_jual', { payload: { ...payload, details: payload.items } });
      if (rpcError) throw rpcError;
      if (!rpcData.success) throw new Error(rpcData.message || 'Gagal menyimpan transaksi jual');

      showToast(`Transaksi jual ${kode} berhasil!`, 'success');

      const pengepulObj = pengepulList.find((p) => p.id === selectedPengepul);
      const unitName = units.find((u) => u.id === selectedUnit)?.nama_unit || '';

      setLastReceipt({
        kode_transaksi: kode,
        tanggal: new Date().toISOString(),
        unit_name: unitName,
        user_name: user?.nama || '-',
        counterpart_name: pengepulObj?.nama_pengepul || '-',
        counterpart_phone: pengepulObj?.kontak || '',
        counterpart_detail: '',
        items: items.map((i) => {
          const stok = stokData.find((x) => x.jenis_sampah_id === i.jenisId);
          return {
            nama_jenis: stok?.nama_jenis || '-',
            satuan: stok?.satuan || 'kg',
            berat: parseFloat(i.berat),
            harga_satuan: i.hargaSatuan,
            subtotal: i.subtotal,
          };
        }),
        total_berat: totalBerat,
        total_nilai: totalNilai,
        catatan: catatan || '',
      });
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  }

  function resetForm() {
    setSelectedUnit(''); setSelectedPengepul('');
    setItems([{ jenisId: '', berat: '', hargaSatuan: 0, subtotal: 0 }]); setCatatan('');
    setLastReceipt(null);
  }

  const isValid = selectedUnit && selectedPengepul && items.every((i) => i.jenisId && parseFloat(i.berat) > 0);

  if (loading) return <Loading message="Memuat data..." />;
  if (error) return <div className="text-center py-16"><p className="text-danger mb-4">{error}</p></div>;

  return (
    <div>
      <PageHeader title="Transaksi Jual ke Pengepul" subtitle="Pilih unit sumber, pengepul, dan sampah yang dijual." />
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <UnitSelector label="Pilih Unit Sumber" allOption={false} value={selectedUnit} onChange={setSelectedUnit} />
              <Select label="Pilih Pengepul" placeholder="Pilih pengepul..." value={selectedPengepul} onChange={setSelectedPengepul}
                options={pengepulList.map((p) => ({ value: p.id, label: p.nama_pengepul }))} />
            </div>
          </Card>

          {selectedUnit && (
            <Card>
              <h3 className="font-headline text-headline-md text-on-surface mb-4">Detail Sampah</h3>
              <div className="space-y-4">
                {items.map((item, idx) => {
                  const selStok = item.jenisId ? stokData.find((x) => x.jenis_sampah_id === item.jenisId) : null;
                  const beratError = selStok && parseFloat(item.berat) > selStok.stok;
                  return (
                    <div key={idx} className="p-4 bg-surface-bright rounded-xl border border-outline-variant">
                      <div className="flex items-center justify-between mb-3">
                        <span className="font-label-sm text-label-sm text-on-surface-variant">Item #{idx + 1}</span>
                        {items.length > 1 && <button onClick={() => removeItem(idx)} className="text-danger text-label-sm hover:underline">Hapus</button>}
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <Select label="Jenis Sampah" placeholder="Pilih dari stok..." value={item.jenisId} onChange={(v) => updateItem(idx, 'jenisId', v)} options={stokOptions} />
                        <Input label={`Berat (${item.satuan || 'kg'})`} placeholder="0.0" inputMode="decimal" value={item.berat} onChange={(e) => updateItem(idx, 'berat', e.target.value)} error={beratError ? 'Melebihi stok!' : ''} />
                        <div><label className="font-label-sm text-label-sm text-on-surface-variant block">Subtotal</label><p className="py-3 font-body-md font-semibold text-primary">{formatCurrency(item.subtotal)}</p></div>
                      </div>
                      {selStok && <p className="text-label-sm text-on-surface-variant mt-2">Stok: {selStok.stok} {selStok.satuan}</p>}
                    </div>
                  );
                })}
              </div>
              <div className="mt-4 flex justify-end">
                <Button variant="secondary" size="sm" icon="add" onClick={addItem}>Tambah Item</Button>
              </div>
              <div className="mt-4"><Input label="Catatan" placeholder="Opsional" value={catatan} onChange={(e) => setCatatan(e.target.value)} /></div>
            </Card>
          )}
        </div>

        <Card className="lg:sticky lg:top-24">
          <h3 className="font-headline text-headline-md text-on-surface mb-4">Ringkasan</h3>
          <div className="space-y-4">
            <div className="flex justify-between text-body-md"><span className="text-on-surface-variant">Unit</span><span className="font-semibold">{units.find((u) => u.id === selectedUnit)?.nama_unit || '-'}</span></div>
            <div className="flex justify-between text-body-md"><span className="text-on-surface-variant">Pengepul</span><span className="font-semibold">{pengepulList.find((p) => p.id === selectedPengepul)?.nama_pengepul || '-'}</span></div>
            <div className="border-t border-outline-variant pt-4 space-y-2">
              <div className="flex justify-between text-body-md"><span className="text-on-surface-variant">Total Berat</span><span className="font-semibold">{totalBerat.toFixed(2)} kg</span></div>
              <div className="flex justify-between items-center pt-2 border-t border-outline-variant"><span className="font-semibold">Total</span><span className="font-headline text-display-currency text-primary">{formatCurrency(totalNilai)}</span></div>
            </div>
            <Button variant="primary" icon="save" fullWidth disabled={!isValid || saving} loading={saving} onClick={() => setShowConfirm(true)}>Simpan Transaksi Jual</Button>
          </div>
        </Card>
      </div>

      {showConfirm && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/30" onClick={() => setShowConfirm(false)} />
          <div className="relative bg-surface rounded-2xl shadow-xl w-full max-w-md p-6">
            <h3 className="font-headline text-headline-md text-on-surface text-center mb-4">Konfirmasi Transaksi Jual</h3>
            <div className="p-4 bg-surface-bright rounded-xl border border-outline-variant mb-6 space-y-2">
              <div className="flex justify-between text-label-sm"><span className="text-on-surface-variant">Unit</span><span className="font-semibold">{units.find((u) => u.id === selectedUnit)?.nama_unit}</span></div>
              <div className="flex justify-between text-label-sm pt-2 border-t border-outline-variant"><span className="text-on-surface-variant">Total</span><span className="text-primary font-semibold">{formatCurrency(totalNilai)}</span></div>
            </div>
            <div className="flex gap-3 justify-end">
              <button onClick={() => setShowConfirm(false)} className="px-4 py-2.5 border border-outline-variant rounded-xl text-on-surface-variant text-label-sm">Batal</button>
              <button onClick={handleSubmit} className="px-4 py-2.5 bg-primary-container text-on-primary rounded-xl text-label-sm flex items-center gap-2 shadow-sm">Simpan</button>
            </div>
          </div>
        </div>
      )}

      {lastReceipt && (
        <StrukReceipt
          open={true}
          type="jual"
          data={lastReceipt}
          onClose={resetForm}
        />
      )}
    </div>
  );
}
