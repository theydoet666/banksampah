import { supabase } from '../services/supabaseClient.js';

let cachedSettings = null;
let lastFetchTime = 0;

/**
 * Fetch system settings with 30-second in-memory caching
 */
export async function fetchSystemSettings() {
  const now = Date.now();
  if (cachedSettings && now - lastFetchTime < 30000) {
    return cachedSettings;
  }

  try {
    const { data } = await supabase.from('system_settings').select('*').limit(1).single();
    if (data) {
      cachedSettings = data;
      lastFetchTime = now;
      return data;
    }
  } catch (err) {
    console.warn('Gagal memuat system_settings untuk PDF:', err);
  }

  return {
    nama_sistem: 'Bala Aga Asri',
    tagline: 'Bank Sampah Desa Belega',
    nama_desa: 'Desa Belega',
    kecamatan: 'Blahbatuh',
    kabupaten: 'Gianyar',
    alamat_lengkap: 'Jl. Raya Belega, Kec. Blahbatuh',
    kontak: '',
    logo_url: '',
  };
}

/**
 * Apply standardized Kop & Logo to jsPDF document
 * @param {import('jspdf').jsPDF} doc
 * @param {Object} options
 * @param {string} options.title - Document / Report title
 * @param {string} [options.subtitle] - Subtitle or additional info
 * @param {string} [options.period] - Period description if any
 * @param {Array<string>} [options.extraInfo] - Additional metadata lines
 * @param {Object} [options.settings] - Pre-fetched system settings
 * @returns {number} Recommended startY for table or next content
 */
export function applyReportHeader(doc, options = {}) {
  const {
    title = 'Laporan Sistem',
    subtitle,
    period,
    extraInfo = [],
    settings = {},
  } = options;

  const pageWidth = doc.internal.pageSize.getWidth();
  const leftMargin = 14;
  const rightMargin = 14;
  const printDateStr = 'Dicetak: ' + new Date().toLocaleString('id-ID');

  const namaSistem = settings.nama_sistem || 'SIMBA ASRI';
  const tagline = settings.tagline || 'Sistem Informasi & Manajemen Bank Sampah Bala Aga Asri';
  const alamat = settings.alamat_lengkap
    ? `${settings.alamat_lengkap}${settings.kabupaten ? ', ' + settings.kabupaten : ''}`
    : `${settings.nama_desa || 'Desa Belega'}, ${settings.kecamatan || 'Blahbatuh'}, ${settings.kabupaten || 'Gianyar'}`;
  const logoUrl = settings.logo_url;

  let textStartX = leftMargin;
  const logoSize = 18;
  const logoY = 10;

  // Render logo if available
  if (logoUrl) {
    try {
      doc.addImage(logoUrl, 'PNG', leftMargin, logoY, logoSize, logoSize);
      textStartX = leftMargin + logoSize + 4;
    } catch (e) {
      console.warn('Gagal menyematkan logo ke PDF:', e);
      textStartX = leftMargin;
    }
  }

  // 1. Nama Sistem (contoh: SIMBA ASRI)
  doc.setFontSize(13.5);
  doc.setFont(undefined, 'bold');
  doc.setTextColor(20, 40, 25);
  doc.text(namaSistem, textStartX, 14.5);

  // 2. Tagline Sistem (contoh: Sistem Informasi & Manajemen Bank Sampah Bala Aga Asri)
  doc.setFontSize(8.5);
  doc.setFont(undefined, 'bold');
  doc.setTextColor(50, 65, 55);
  doc.text(tagline, textStartX, 19);

  // 3. Alamat Lengkap
  doc.setFontSize(7.5);
  doc.setFont(undefined, 'normal');
  doc.setTextColor(100, 110, 105);
  doc.text(alamat, textStartX, 23);

  // Print Date at top-right
  doc.setFontSize(7.5);
  doc.setTextColor(120, 125, 120);
  doc.text(printDateStr, pageWidth - rightMargin, 14.5, { align: 'right' });

  // 4. Report Title
  doc.setFontSize(11);
  doc.setFont(undefined, 'bold');
  doc.setTextColor(0, 100, 60); // Primary green
  doc.text(title, textStartX, 29);

  let currentY = 29;

  // 5. Subtitle / Period / Extra Info if exists
  const subTexts = [];
  if (subtitle) subTexts.push(subtitle);
  if (period) subTexts.push(period);
  if (extraInfo.length > 0) subTexts.push(...extraInfo);

  if (subTexts.length > 0) {
    currentY += 4.5;
    doc.setFontSize(8);
    doc.setFont(undefined, 'normal');
    doc.setTextColor(60, 65, 60);
    doc.text(subTexts.join('  |  '), textStartX, currentY);
  }

  // Divider Line
  const dividerY = Math.max(currentY + 4, logoY + logoSize + 3);
  doc.setDrawColor(200, 215, 205);
  doc.setLineWidth(0.5);
  doc.line(leftMargin, dividerY, pageWidth - rightMargin, dividerY);

  return dividerY + 3.5;
}
