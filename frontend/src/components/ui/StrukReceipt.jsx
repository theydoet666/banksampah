import { useState, useEffect } from 'react';
import { supabase } from '../../services/supabaseClient.js';
import { formatCurrency, formatDateTime } from '../../utils/helpers.js';

function SettingsProvider({ children }) {
  const [settings, setSettings] = useState(null);

  useEffect(() => {
    supabase.from('system_settings').select('*').limit(1).single()
      .then(({ data }) => setSettings(data || null))
      .catch(() => setSettings(null));
  }, []);

  return children(settings);
}

export default function StrukReceipt({ open, onClose, type, data }) {
  if (!open) return null;

  return (
    <SettingsProvider>
      {(settings) => (
        <ReceiptModal
          settings={settings}
          type={type}
          data={data}
          onClose={onClose}
        />
      )}
    </SettingsProvider>
  );
}

function ReceiptModal({ settings, type, data, onClose }) {
  const titles = { beli: 'Bukti Transaksi Pembelian', jual: 'Bukti Transaksi Penjualan', penarikan: 'Bukti Penarikan Saldo' };
  const title = titles[type] || 'Bukti Transaksi';
  const isBeli = type === 'beli';
  const isPenarikan = type === 'penarikan';
  const noKode = isPenarikan ? data.kode_pengajuan : data.kode_transaksi;

  const namaSistem = settings?.nama_sistem || 'Bala Aga Asri';
  const tagline = settings?.tagline || 'Bank Sampah Desa Belega';
  const namaDesa = settings?.nama_desa || 'Desa Belega';
  const kecamatan = settings?.kecamatan || 'Blahbatuh';
  const kabupaten = settings?.kabupaten || 'Gianyar';
  const alamat = settings?.alamat_lengkap || 'Jl. Raya Belega, Kec. Blahbatuh';
  const kontak = settings?.kontak || '';
  const logoUrl = settings?.logo_url || '';

  function handlePrint() {
    window.print();
  }

function formatWhatsAppNumber(phone) {
  if (!phone) return null;
  const clean = String(phone).replace(/\D/g, '');
  if (!clean) return null;
  if (clean.startsWith('0')) {
    return '62' + clean.slice(1);
  }
  if (clean.startsWith('8')) {
    return '62' + clean;
  }
  if (clean.startsWith('62') && clean.length >= 10) {
    return clean;
  }
  if (clean.length >= 9) {
    return clean;
  }
  return null;
}

  function handleShareWhatsApp() {
    let text = `*${title}*\n\n`;
    text += `*${namaSistem}*\n`;
    text += `${tagline}\n`;
    text += `${namaDesa}, ${kecamatan}, ${kabupaten}\n`;
    text += `────────────────────\n`;
    text += `No: ${noKode}\n`;
    text += `Tanggal: ${formatDateTime(data.tanggal)}\n`;
    text += `Unit: ${data.unit_name}\n`;
    text += `${isPenarikan ? 'Disetujui Oleh' : (isBeli ? 'Petugas' : 'Operator')}: ${data.user_name}\n`;
    text += `────────────────────\n`;
    if (isPenarikan) {
      text += `Nasabah: ${data.counterpart_name}\n`;
      text += `Jumlah Ditarik: ${formatCurrency(data.jumlah)}\n`;
      text += `Metode: ${data.metode}\n`;
      text += `Saldo Sebelum: ${formatCurrency(data.saldo_sebelum)}\n`;
      text += `Sisa Saldo: ${formatCurrency(data.saldo_sesudah)}\n`;
    } else {
      text += `${isBeli ? 'Nasabah' : 'Pengepul'}: ${data.counterpart_name}\n`;
      if (data.counterpart_detail) text += `Unit Nasabah: ${data.counterpart_detail}\n`;
      text += `────────────────────\n`;
      text += `Item:\n`;
      for (const item of data.items) {
        text += `  - ${item.nama_jenis}: ${item.berat} ${item.satuan} x ${formatCurrency(item.harga_satuan)} = ${formatCurrency(item.subtotal)}\n`;
      }
      text += `────────────────────\n`;
      text += `Total Berat: ${data.total_berat.toFixed(2)} kg\n`;
      text += `Total: ${formatCurrency(data.total_nilai)}\n`;
    }
    if (data.catatan) {
      text += `\n\nCatatan: ${data.catatan}`;
    }
    text += `\n\nTerima kasih telah menjadi nasabah ${namaSistem}.`;

    const targetPhone = formatWhatsAppNumber(data.counterpart_phone);
    const url = targetPhone
      ? `https://wa.me/${targetPhone}?text=${encodeURIComponent(text)}`
      : `https://wa.me/?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank');
  }

  function handleClose() {
    onClose();
  }

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 receipt-overlay">
      <div className="fixed inset-0 bg-black/40 backdrop-blur-sm" onClick={handleClose} />
      <div id="receipt-content" className="relative bg-white rounded-2xl shadow-2xl w-full max-w-xl max-h-[90vh] overflow-auto p-6 sm:p-8">
        <div className="flex items-center justify-between mb-6">
          <h2 className="font-headline text-headline-md text-on-surface">{title}</h2>
          <button onClick={handleClose} className="p-1.5 hover:bg-surface-container-low rounded-lg transition-colors no-print">
            <span className="material-symbols-outlined text-on-surface-variant">close</span>
          </button>
        </div>

        <div className="border-b border-outline-variant pb-6 mb-6">
          <div className="flex items-center gap-4">
            {logoUrl ? (
              <img src={logoUrl} alt="" className="w-16 h-16 rounded-full object-cover border border-outline-variant" />
            ) : (
              <div className="w-16 h-16 rounded-full bg-primary-light flex items-center justify-center">
                <span className="material-symbols-outlined text-[32px] text-primary">recycling</span>
              </div>
            )}
            <div>
              <h3 className="font-headline text-headline-md font-bold text-primary">{namaSistem}</h3>
              <p className="text-body-sm text-on-surface-variant">{tagline}</p>
              <p className="text-label-sm text-on-surface-variant">{namaDesa}, {kecamatan}, {kabupaten}</p>
              <p className="text-label-sm text-on-surface-variant">{alamat}{kontak ? ` | ${kontak}` : ''}</p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 mb-6">
          <div>
            <p className="text-label-sm text-on-surface-variant">{isPenarikan ? 'Kode Pengajuan' : 'No. Transaksi'}</p>
            <p className="text-body-md font-semibold text-on-surface">{noKode}</p>
          </div>
          <div>
            <p className="text-label-sm text-on-surface-variant">Tanggal</p>
            <p className="text-body-md font-semibold text-on-surface">{formatDateTime(data.tanggal)}</p>
          </div>
          <div>
            <p className="text-label-sm text-on-surface-variant">Unit</p>
            <p className="text-body-md text-on-surface">{data.unit_name}</p>
          </div>
          <div>
            <p className="text-label-sm text-on-surface-variant">{isPenarikan ? 'Disetujui Oleh' : (isBeli ? 'Petugas' : 'Operator')}</p>
            <p className="text-body-md text-on-surface">{data.user_name}</p>
          </div>
        </div>

        <div className="p-4 bg-surface-bright rounded-xl border border-outline-variant mb-6">
          <p className="text-label-sm text-on-surface-variant mb-1">{isBeli || isPenarikan ? 'Nasabah' : 'Pengepul'}</p>
          <p className="text-body-md font-semibold text-on-surface">{data.counterpart_name}</p>
          {data.counterpart_detail && (
            <p className="text-label-sm text-on-surface-variant">{data.counterpart_detail}</p>
          )}
        </div>

        {isPenarikan ? (
          <div className="p-4 bg-surface-bright rounded-xl border border-outline-variant mb-6 space-y-3">
            <div className="flex justify-between text-body-md">
              <span className="text-on-surface-variant">Jumlah Ditarik</span>
              <span className="font-headline text-display-currency text-warning">{formatCurrency(data.jumlah)}</span>
            </div>
            <div className="flex justify-between text-body-md pt-2 border-t border-outline-variant">
              <span className="text-on-surface-variant">Metode</span>
              <span className="font-semibold text-on-surface capitalize">{data.metode}</span>
            </div>
            <div className="flex justify-between text-body-md pt-2 border-t border-outline-variant">
              <span className="text-on-surface-variant">Saldo Sebelum</span>
              <span className="font-semibold text-on-surface">{formatCurrency(data.saldo_sebelum)}</span>
            </div>
            <div className="flex justify-between text-body-md pt-2 border-t border-outline-variant">
              <span className="text-on-surface-variant">Sisa Saldo</span>
              <span className="font-semibold text-success">{formatCurrency(data.saldo_sesudah)}</span>
            </div>
          </div>
        ) : (
          <>
            <div className="mb-6">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-outline-variant">
                    <th className="text-left py-2 text-label-sm font-label-sm text-on-surface-variant font-medium">Item</th>
                    <th className="text-right py-2 text-label-sm font-label-sm text-on-surface-variant font-medium">Berat</th>
                    <th className="text-right py-2 text-label-sm font-label-sm text-on-surface-variant font-medium">Harga</th>
                    <th className="text-right py-2 text-label-sm font-label-sm text-on-surface-variant font-medium">Jumlah</th>
                  </tr>
                </thead>
                <tbody>
                  {(data.items || []).map((item, idx) => (
                    <tr key={idx} className="border-b border-outline-variant/50">
                      <td className="py-2.5 text-body-md text-on-surface">{item.nama_jenis}</td>
                      <td className="py-2.5 text-body-md text-on-surface text-right">{item.berat} {item.satuan}</td>
                      <td className="py-2.5 text-body-md text-on-surface-variant text-right">{formatCurrency(item.harga_satuan)}</td>
                      <td className="py-2.5 text-body-md text-on-surface font-semibold text-right">{formatCurrency(item.subtotal)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="border-t border-outline-variant pt-4 mb-6 space-y-2">
              <div className="flex justify-between text-body-md">
                <span className="text-on-surface-variant">Total Berat</span>
                <span className="font-semibold text-on-surface">{data.total_berat.toFixed(2)} kg</span>
              </div>
              <div className="flex justify-between items-center pt-3 border-t border-outline-variant">
                <span className="text-body-lg font-semibold text-on-surface">Total</span>
                <span className="font-headline text-display-currency text-primary">{formatCurrency(data.total_nilai)}</span>
              </div>
            </div>
          </>
        )}

        {data.catatan && (
          <div className="p-3 bg-surface-bright rounded-lg border border-outline-variant mb-6">
            <p className="text-label-sm text-on-surface-variant">Catatan</p>
            <p className="text-body-md text-on-surface">{data.catatan}</p>
          </div>
        )}

        <div className="border-t border-outline-variant pt-4 mb-6">
          <p className="text-center text-label-sm text-on-surface-variant">
            Terima kasih telah menjadi nasabah {namaSistem}.
          </p>
          <p className="text-center text-label-sm text-on-surface-variant mt-1">
            {namaDesa}, {kecamatan}, {kabupaten}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 no-print">
          <button
            onClick={handlePrint}
            className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-primary-container text-on-primary rounded-xl font-label-sm hover:bg-primary transition-colors"
          >
            <span className="material-symbols-outlined text-[18px]">print</span>
            Cetak Struk
          </button>
          <button
            onClick={handleShareWhatsApp}
            className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-[#25D366] text-white rounded-xl font-label-sm hover:bg-[#20bd5a] transition-colors"
          >
            <span className="material-symbols-outlined text-[18px]">send</span>
            Bagikan WhatsApp
          </button>
        </div>

        <style>{`
          @media print {
            body * { visibility: hidden; }
            #receipt-content, #receipt-content * { visibility: visible; }
            #receipt-content { position: absolute; left: 0; top: 0; width: 100%; max-width: 100%; box-shadow: none; border-radius: 0; }
            .no-print { display: none !important; }
          }
        `}</style>
      </div>
    </div>
  );
}
