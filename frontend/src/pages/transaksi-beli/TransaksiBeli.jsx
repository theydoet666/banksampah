import { useState, useEffect } from 'react';
import Card from '../../components/ui/Card.jsx';
import Button from '../../components/ui/Button.jsx';
import Input from '../../components/ui/Input.jsx';
import Select from '../../components/ui/Select.jsx';
import StrukReceipt from '../../components/ui/StrukReceipt.jsx';
import PageHeader from '../../components/ui/PageHeader.jsx';
import Loading from '../../components/ui/Loading.jsx';
import { useToastContext } from '../../components/layout/DashboardLayout.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { supabase } from '../../services/supabaseClient.js';
import { formatCurrency } from '../../utils/helpers.js';

export default function TransaksiBeli() {
  const { showToast } = useToastContext();
  const { isPetugas, user } = useAuth();

  const [nasabahList, setNasabahList] = useState([]);
  const [hargaList, setHargaList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Form state
  const [selectedNasabahUnitId, setSelectedNasabahUnitId] = useState('');
  const [items, setItems] = useState([{ jenisId: '', berat: '', hargaSatuan: 0, subtotal: 0 }]);
  const [catatan, setCatatan] = useState('');
  const [showConfirm, setShowConfirm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [lastReceipt, setLastReceipt] = useState(null);

  useEffect(() => {
    fetchData();
  }, []);

  async function fetchData() {
    setLoading(true);
    setError('');
    try {
      const [nuRes, jenisRes, beliRes] = await Promise.all([
        supabase.from('nasabah_unit').select(`
          id,
          kode_nasabah_unit,
          saldo_saat_ini,
          unit_id,
          nasabah (id, nama, no_hp),
          units (nama_unit)
        `),
        supabase.from('jenis_sampah').select('*, kategori_sampah(nama_kategori)'),
        supabase.from('harga_beli').select('*').order('tanggal_berlaku', { ascending: false })
      ]);

      if (nuRes.error) throw nuRes.error;
      if (jenisRes.error) throw jenisRes.error;
      if (beliRes.error) throw beliRes.error;

      const formattedNasabah = [];
      const grouped = {};
      for (const nu of nuRes.data || []) {
        if (!grouped[nu.nasabah.id]) {
          grouped[nu.nasabah.id] = {
            id: nu.nasabah.id,
            nama: nu.nasabah.nama,
            no_hp: nu.nasabah.no_hp || '',
            units: []
          };
          formattedNasabah.push(grouped[nu.nasabah.id]);
        }
        grouped[nu.nasabah.id].units.push({
          id: nu.id,
          kode: nu.kode_nasabah_unit,
          unit_name: nu.units?.nama_unit,
          unit_id: nu.unit_id,
          saldo: nu.saldo_saat_ini
        });
      }
      setNasabahList(formattedNasabah);

      const hargaAktif = (jenisRes.data || []).map(j => {
        const latestBeli = (beliRes.data || []).find(b => b.jenis_sampah_id === j.id);
        return {
          ...j,
          kategori_nama: j.kategori_sampah?.nama_kategori,
          harga_beli: latestBeli ? latestBeli.harga_satuan : 0,
          jenis_sampah_id: j.id
        };
      });
      setHargaList(hargaAktif);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  // Nasabah dropdown options: [{ id: nasabahUnit.id, label: "nama — unit_name (saldo)" }]
  const nasabahOptions = [];
  for (const n of nasabahList) {
    for (const u of n.units) {
      nasabahOptions.push({
        value: u.id,
        label: `${n.nama} — ${u.kode || u.unit_name} (Saldo: ${formatCurrency(u.saldo)})`,
      });
    }
  }

  const selectedNasabahUnit = nasabahList
    .flatMap((n) => n.units)
    .find((u) => u.id === selectedNasabahUnitId);

  // Jenis sampah dropdown grouped by kategori
  const jenisByKategori = {};
  for (const h of hargaList) {
    const kat = h.kategori_nama || 'Lainnya';
    if (!jenisByKategori[kat]) jenisByKategori[kat] = [];
    jenisByKategori[kat].push(h);
  }

  const totalBerat = items.reduce((s, i) => s + (parseFloat(i.berat) || 0), 0);
  const totalNilai = items.reduce((s, i) => s + i.subtotal, 0);

  function updateItem(idx, field, value) {
    const newItems = [...items];
    newItems[idx][field] = value;

    if (field === 'jenisId') {
      const harga = hargaList.find((h) => h.jenis_sampah_id === value);
      newItems[idx].hargaSatuan = harga?.harga_beli || 0;
      const berat = parseFloat(newItems[idx].berat) || 0;
      newItems[idx].subtotal = berat * (harga?.harga_beli || 0);
    }
    if (field === 'berat') {
      const berat = parseFloat(value) || 0;
      newItems[idx].subtotal = berat * (newItems[idx].hargaSatuan || 0);
    }
    setItems(newItems);
  }

  function addItem() {
    setItems([...items, { jenisId: '', berat: '', hargaSatuan: 0, subtotal: 0 }]);
  }

  function removeItem(idx) {
    if (items.length > 1) setItems(items.filter((_, i) => i !== idx));
  }

  async function handleSubmit() {
    setShowConfirm(false);
    setSaving(true);
    try {
      if (!selectedNasabahUnit) throw new Error("Pilih nasabah unit.");
      
      const kode = 'TRB-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6);
      const payload = {
        kode_transaksi: kode,
        nasabah_unit_id: selectedNasabahUnitId,
        unit_id: selectedNasabahUnit.unit_id,
        petugas_id: user?.id,
        tanggal_transaksi: new Date().toISOString(),
        catatan: catatan || '',
        details: items.map((i) => ({
          jenis_sampah_id: i.jenisId,
          berat_kg: parseFloat(i.berat),
          harga_satuan: parseFloat(i.hargaSatuan),
          subtotal: parseFloat(i.subtotal)
        })),
      };

      const { data: rpcData, error: rpcError } = await supabase.rpc('simpan_transaksi_beli', { payload });
      if (rpcError) throw rpcError;
      if (!rpcData.success) throw new Error(rpcData.message || 'Gagal menyimpan transaksi');

      showToast(`Transaksi ${kode} berhasil disimpan!`, 'success');

      const nasabahObj = nasabahList.find((n) =>
        n.units.some((u) => u.id === selectedNasabahUnitId)
      );

      setLastReceipt({
        kode_transaksi: kode,
        tanggal: new Date().toISOString(),
        unit_name: selectedNasabahUnit?.unit_name || user?.unit_name || '-',
        user_name: user?.nama || '-',
        counterpart_name: nasabahObj?.nama || '-',
        counterpart_phone: nasabahObj?.no_hp || '',
        counterpart_detail: selectedNasabahUnit?.unit_name || '',
        items: items.map((i) => ({
          nama_jenis: hargaList.find((j) => j.jenis_sampah_id === i.jenisId)?.nama_jenis || '-',
          satuan: hargaList.find((j) => j.jenis_sampah_id === i.jenisId)?.satuan || 'kg',
          berat: parseFloat(i.berat),
          harga_satuan: i.hargaSatuan,
          subtotal: i.subtotal,
        })),
        total_berat: totalBerat,
        total_nilai: totalNilai,
        catatan: catatan || '',
      });
      fetchData();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  }

  function resetForm() {
    setSelectedNasabahUnitId('');
    setItems([{ jenisId: '', berat: '', hargaSatuan: 0, subtotal: 0 }]);
    setCatatan('');
    setLastReceipt(null);
  }

  const isValid = selectedNasabahUnitId && items.every((i) => i.jenisId && parseFloat(i.berat) > 0);

  if (loading) return <Loading message="Memuat data..." />;
  if (error) return (
    <div className="text-center py-16">
      <p className="text-danger mb-4">{error}</p>
      <Button variant="secondary" onClick={fetchData}>Coba Lagi</Button>
    </div>
  );

  return (
    <div>
      <PageHeader
        title="Transaksi Beli Sampah"
        subtitle={isPetugas ? `Input transaksi di ${user?.unit_name || 'unit Anda'} — langsung tersimpan` : 'Lihat transaksi beli seluruh unit'}
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {/* Nasabah */}
          <Card>
            <h3 className="font-headline text-headline-md text-on-surface mb-4">Informasi Nasabah</h3>
            <Select
              label="Pilih Nasabah"
              placeholder="Cari nasabah..."
              options={nasabahOptions}
              value={selectedNasabahUnitId}
              onChange={(v) => setSelectedNasabahUnitId(v)}
            />
            {selectedNasabahUnit && (
              <div className="mt-3 p-3 bg-primary-light/30 rounded-xl text-label-sm text-primary">
                Saldo tersedia: <strong>{formatCurrency(selectedNasabahUnit.saldo)}</strong> &middot; {selectedNasabahUnit.unit_name}
              </div>
            )}
          </Card>

          {/* Detail Sampah */}
          <Card>
            <h3 className="font-headline text-headline-md text-on-surface mb-4">Detail Sampah</h3>

            <div className="space-y-4">
              {items.map((item, idx) => (
                <div key={idx} className="p-4 bg-surface-bright rounded-xl border border-outline-variant">
                  <div className="flex items-center justify-between mb-3">
                    <span className="font-label-sm text-label-sm text-on-surface-variant">Item #{idx + 1}</span>
                    {items.length > 1 && (
                      <button onClick={() => removeItem(idx)} className="text-danger text-label-sm hover:underline">Hapus</button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <Select
                      label="Jenis Sampah"
                      placeholder="Pilih jenis..."
                      value={item.jenisId}
                      onChange={(v) => updateItem(idx, 'jenisId', v)}
                      options={hargaList.map((j) => ({
                        value: j.jenis_sampah_id,
                        label: `${j.nama_jenis} (${formatCurrency(j.harga_beli)}/${j.satuan})`,
                      }))}
                    />
                    <Input
                      label={`Berat (${hargaList.find((j) => j.jenis_sampah_id === item.jenisId)?.satuan || 'kg'})`}
                      placeholder="0.0"
                      inputMode="decimal"
                      value={item.berat}
                      onChange={(e) => updateItem(idx, 'berat', e.target.value)}
                      iconRight="scale"
                    />
                    <div>
                      <label className="font-label-sm text-label-sm text-on-surface-variant block">Subtotal</label>
                      <p className="py-3 font-body-md font-semibold text-primary">
                        {formatCurrency(item.subtotal)}
                      </p>
                    </div>
                  </div>
                  {item.jenisId && (
                    <p className="text-label-sm text-on-surface-variant mt-2">
                      Harga beli: {formatCurrency(item.hargaSatuan)}/{hargaList.find((j) => j.jenis_sampah_id === item.jenisId)?.satuan || 'kg'}
                    </p>
                  )}
                </div>
              ))}
            </div>

            <div className="mt-4 flex justify-end">
              <Button variant="secondary" size="sm" icon="add" onClick={addItem}>Tambah Item</Button>
            </div>

            <div className="mt-4">
              <Input
                label="Catatan (Opsional)"
                placeholder="Catatan tambahan..."
                value={catatan}
                onChange={(e) => setCatatan(e.target.value)}
              />
            </div>
          </Card>
        </div>

        {/* Ringkasan */}
        <div>
          <Card className="lg:sticky lg:top-24">
            <h3 className="font-headline text-headline-md text-on-surface mb-4">Ringkasan Transaksi</h3>

            <div className="space-y-4">
              <div>
                <p className="text-label-sm text-on-surface-variant">Nasabah</p>
                <p className="text-body-md font-semibold text-on-surface">
                  {selectedNasabahUnit
                    ? nasabahList.find((n) => n.units.some((u) => u.id === selectedNasabahUnitId))?.nama
                    : 'Belum dipilih'}
                </p>
                {selectedNasabahUnit && (
                  <p className="text-label-sm text-on-surface-variant">{selectedNasabahUnit.unit_name}</p>
                )}
              </div>

              <div className="border-t border-outline-variant pt-4">
                <p className="text-label-sm text-on-surface-variant mb-2">Item Sampah</p>
                {items.filter((i) => i.jenisId && i.berat).map((i, idx) => {
                  const jenis = hargaList.find((j) => j.jenis_sampah_id === i.jenisId);
                  return (
                    <div key={idx} className="flex justify-between text-body-md py-1">
                      <span className="text-on-surface">{jenis?.nama_jenis}</span>
                      <span className="text-on-surface-variant">{i.berat} {jenis?.satuan || 'kg'}</span>
                    </div>
                  );
                })}
                {items.filter((i) => i.jenisId && i.berat).length === 0 && (
                  <p className="text-body-md text-on-surface-variant italic">Belum ada item</p>
                )}
              </div>

              <div className="border-t border-outline-variant pt-4 space-y-2">
                <div className="flex justify-between text-body-md">
                  <span className="text-on-surface-variant">Total Berat</span>
                  <span className="font-semibold text-on-surface">{totalBerat.toFixed(2)} kg</span>
                </div>
                <div className="flex justify-between items-center pt-2 border-t border-outline-variant">
                  <span className="text-body-md font-semibold text-on-surface">Total</span>
                  <span className="font-headline text-display-currency text-primary">
                    {formatCurrency(totalNilai)}
                  </span>
                </div>
              </div>

              <Button
                variant="primary"
                icon="save"
                fullWidth
                disabled={!isValid || saving}
                loading={saving}
                onClick={() => setShowConfirm(true)}
              >
                Simpan Transaksi
              </Button>
            </div>
          </Card>
        </div>
      </div>

      {/* Konfirmasi */}
      {showConfirm && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/30" onClick={() => setShowConfirm(false)} />
          <div className="relative bg-surface rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="p-6">
              <div className="w-12 h-12 rounded-full bg-primary-light flex items-center justify-center mb-4 mx-auto">
                <span className="material-symbols-outlined text-primary text-[28px]">receipt_long</span>
              </div>
              <h3 className="font-headline text-headline-md text-on-surface text-center mb-2">Simpan Transaksi?</h3>
              <p className="text-body-md text-on-surface-variant text-center mb-4">
                Transaksi akan langsung tersimpan tanpa approval. Saldo nasabah & stok unit langsung ter-update.
              </p>

              <div className="p-4 bg-surface-bright rounded-xl border border-outline-variant space-y-2 mb-6">
                <div className="flex justify-between text-label-sm">
                  <span className="text-on-surface-variant">Nasabah</span>
                  <span className="text-on-surface font-semibold">
                    {nasabahList.find((n) => n.units.some((u) => u.id === selectedNasabahUnitId))?.nama}
                  </span>
                </div>
                <div className="flex justify-between text-label-sm pt-2 border-t border-outline-variant">
                  <span className="text-on-surface-variant">Total Nilai</span>
                  <span className="text-primary font-semibold">{formatCurrency(totalNilai)}</span>
                </div>
              </div>

              <div className="flex gap-3 justify-end">
                <button onClick={() => setShowConfirm(false)} className="px-4 py-2.5 border border-outline-variant rounded-xl text-on-surface-variant hover:bg-surface-container-low transition-colors text-label-sm font-label-sm">Batal</button>
                <button onClick={handleSubmit} className="px-4 py-2.5 bg-primary-container text-on-primary rounded-xl hover:bg-primary transition-colors text-label-sm font-label-sm flex items-center gap-2 shadow-sm">
                  <span className="material-symbols-outlined text-[16px]">check</span>
                  Ya, Simpan
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {lastReceipt && (
        <StrukReceipt
          open={true}
          type="beli"
          data={lastReceipt}
          onClose={resetForm}
        />
      )}
    </div>
  );
}
