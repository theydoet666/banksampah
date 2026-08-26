import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Card from '../../components/ui/Card.jsx';
import Button from '../../components/ui/Button.jsx';
import StatusBadge from '../../components/ui/StatusBadge.jsx';
import PageHeader from '../../components/ui/PageHeader.jsx';
import Loading from '../../components/ui/Loading.jsx';
import { supabase } from '../../services/supabaseClient.js';
import { formatCurrency, formatDate } from '../../utils/helpers.js';

export default function StatusPengajuan() {
  const [pengajuanList, setPengajuanList] = useState([]);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => { fetchPengajuan(); }, []);

  async function fetchPengajuan() {
    try {
      const { data, error } = await supabase.from('pengajuan_penarikan').select(`
        id,
        kode_pengajuan,
        jumlah,
        metode,
        tanggal_pengajuan,
        status,
        alasan_penolakan,
        tanggal_diproses,
        nasabah_unit (
          nasabah (nama)
        ),
        units (nama_unit),
        diproses_oleh_user:users!diproses_oleh(nama)
      `).order('tanggal_pengajuan', { ascending: false });

      if (error) throw error;

      const items = (data || []).map(function (p) {
        return {
          id: p.kode_pengajuan || p.id,
          nasabah: p.nasabah_unit?.nasabah?.nama || '-',
          unit: p.units?.nama_unit || '-',
          jumlah: p.jumlah,
          metode: p.metode,
          tanggal: p.tanggal_pengajuan,
          status: p.status,
          diproses_oleh: p.diproses_oleh_user?.nama || '-',
          tanggal_diproses: p.tanggal_diproses,
          alasan: p.alasan_penolakan,
        };
      });
      setPengajuanList(items);
    } catch {
      // silently ignore for petugas — data will be empty
    } finally {
      setLoading(false);
    }
  }

  const filtered = filter === 'all'
    ? pengajuanList
    : pengajuanList.filter(function (p) { return p.status === filter; });

  if (loading) return <Loading message="Memuat data pengajuan..." />;

  return (
    <div>
      <PageHeader
        title="Status Pengajuan Penarikan"
        subtitle="Pantau status pengajuan penarikan saldo yang telah Anda ajukan"
        actions={
          <Button icon="add" onClick={() => navigate('/penarikan')}>
            Ajukan Baru
          </Button>
        }
      />

      <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
        {[
          { value: 'all', label: 'Semua' },
          { value: 'menunggu_persetujuan', label: 'Menunggu' },
          { value: 'disetujui', label: 'Disetujui' },
          { value: 'ditolak', label: 'Ditolak' },
        ].map((f) => (
          <button
            key={f.value}
            onClick={() => setFilter(f.value)}
            className={`px-4 py-2 rounded-lg font-body-md font-semibold transition-all whitespace-nowrap ${
              filter === f.value
                ? 'bg-primary-container text-on-primary'
                : 'bg-surface text-on-surface-variant hover:bg-surface-container-low'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 && (
        <Card>
          <p className="text-center text-on-surface-variant py-8">Belum ada pengajuan penarikan.</p>
        </Card>
      )}

      {filtered.length > 0 && (
        <>
          <div className="hidden lg:block">
            <Card padding={false}>
              <table className="w-full">
                <thead>
                  <tr className="border-b border-outline-variant bg-surface">
                    <th className="text-left px-4 py-3 text-label-sm text-on-surface-variant">Kode</th>
                    <th className="text-left px-4 py-3 text-label-sm text-on-surface-variant">Nasabah</th>
                    <th className="text-left px-4 py-3 text-label-sm text-on-surface-variant">Unit</th>
                    <th className="text-right px-4 py-3 text-label-sm text-on-surface-variant">Jumlah</th>
                    <th className="text-left px-4 py-3 text-label-sm text-on-surface-variant">Tanggal</th>
                    <th className="text-center px-4 py-3 text-label-sm text-on-surface-variant">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((item) => (
                    <tr key={item.id} className="border-b border-outline-variant/50">
                      <td className="px-4 py-3 text-body-md font-semibold text-primary-container">{item.id}</td>
                      <td className="px-4 py-3 text-body-md text-on-surface">{item.nasabah}</td>
                      <td className="px-4 py-3 text-body-md text-on-surface-variant">{item.unit}</td>
                      <td className="px-4 py-3 text-right text-body-md font-semibold text-on-surface">{formatCurrency(item.jumlah)}</td>
                      <td className="px-4 py-3 text-body-md text-on-surface-variant">{formatDate(item.tanggal)}</td>
                      <td className="px-4 py-3 text-center"><StatusBadge status={item.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
          </div>

          <div className="lg:hidden space-y-3">
            {filtered.map((item) => (
              <Card key={item.id}>
                <div className="flex justify-between items-start mb-3">
                  <div>
                    <p className="font-body-md font-semibold text-on-surface">{item.nasabah}</p>
                    <p className="text-label-sm text-on-surface-variant">{item.unit} &middot; {item.id}</p>
                  </div>
                  <StatusBadge status={item.status} />
                </div>
                <div className="flex justify-between items-end pt-3 border-t border-outline-variant/50">
                  <div>
                    <p className="text-display-currency font-headline text-on-surface">{formatCurrency(item.jumlah)}</p>
                    <p className="text-label-sm text-on-surface-variant">{formatDate(item.tanggal)}</p>
                  </div>
                  {item.status === 'ditolak' && (
                    <p className="text-label-sm text-danger max-w-[50%] text-right">{item.alasan}</p>
                  )}
                </div>
              </Card>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
