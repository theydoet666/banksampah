import XLSX from 'xlsx';
import fs from 'fs';
import crypto from 'crypto';

const wb = XLSX.readFile('D:/project/Bank-Sampah-BAA-Supabase/App_Bank_Sampah_BAA.xlsx');

const escape = (str) => {
  if (str === null || str === undefined) return 'NULL';
  if (typeof str === 'number') return String(str);
  return `'` + String(str).replace(/'/g, `''`) + `'`;
};

const idMap = {};
function getUUID(oldId) {
  if (!oldId) return null;
  if (!idMap[oldId]) {
    idMap[oldId] = crypto.randomUUID();
  }
  return idMap[oldId];
}

let sql = `-- Hapus data lama agar tidak duplikat jika dijalankan ulang
TRUNCATE TABLE harga_jual, harga_beli, jenis_sampah, kategori_sampah, pengepul, units CASCADE;

`;

// 1. Units
if (wb.Sheets['Units']) {
  const data = XLSX.utils.sheet_to_json(wb.Sheets['Units']);
  if (data.length) {
    sql += `-- Data Units\nINSERT INTO units (id, nama_unit, banjar, penanggung_jawab) VALUES\n`;
    sql += data.map(row => {
      const uId = getUUID(row.id);
      return `('${uId}', ${escape(row.nama_unit)}, ${escape(row.banjar)}, ${escape(row.penanggung_jawab)})`;
    }).join(',\n') + ';\n\n';
  }
}

// 2. Kategori Sampah
if (wb.Sheets['KategoriSampah']) {
  const data = XLSX.utils.sheet_to_json(wb.Sheets['KategoriSampah']);
  if (data.length) {
    sql += `-- Data Kategori Sampah\nINSERT INTO kategori_sampah (id, nama_kategori, deskripsi, kelompok_lh) VALUES\n`;
    sql += data.map(row => {
      const kId = getUUID(row.id);
      return `('${kId}', ${escape(row.nama_kategori)}, ${escape(row.deskripsi)}, ${escape(row.kelompok_lh)})`;
    }).join(',\n') + ';\n\n';
  }
}

// 3. Jenis Sampah
if (wb.Sheets['JenisSampah']) {
  const data = XLSX.utils.sheet_to_json(wb.Sheets['JenisSampah']);
  if (data.length) {
    sql += `-- Data Jenis Sampah\nINSERT INTO jenis_sampah (id, kategori_id, nama_jenis, satuan) VALUES\n`;
    sql += data.map(row => {
      const jId = getUUID(row.id);
      const kId = getUUID(row.kategori_id);
      return `('${jId}', '${kId}', ${escape(row.nama_jenis)}, ${escape(row.satuan)})`;
    }).join(',\n') + ';\n\n';
  }
}

// 4. Harga Beli
if (wb.Sheets['HargaBeli']) {
  const data = XLSX.utils.sheet_to_json(wb.Sheets['HargaBeli']);
  if (data.length) {
    sql += `-- Data Harga Beli\nINSERT INTO harga_beli (jenis_sampah_id, harga_satuan) VALUES\n`;
    sql += data.map(row => {
      const jId = getUUID(row.jenis_sampah_id);
      if(!jId) return null;
      return `('${jId}', ${row.harga_satuan})`;
    }).filter(Boolean).join(',\n') + ';\n\n';
  }
}

// 5. Harga Jual
if (wb.Sheets['HargaJual']) {
  const data = XLSX.utils.sheet_to_json(wb.Sheets['HargaJual']);
  if (data.length) {
    sql += `-- Data Harga Jual\nINSERT INTO harga_jual (jenis_sampah_id, harga_satuan) VALUES\n`;
    sql += data.map(row => {
      const jId = getUUID(row.jenis_sampah_id);
      if(!jId) return null;
      return `('${jId}', ${row.harga_satuan})`;
    }).filter(Boolean).join(',\n') + ';\n\n';
  }
}

// 6. Pengepul
if (wb.Sheets['Pengepul']) {
  const data = XLSX.utils.sheet_to_json(wb.Sheets['Pengepul']);
  if (data.length) {
    sql += `-- Data Pengepul\nINSERT INTO pengepul (id, nama_pengepul, alamat) VALUES\n`;
    sql += data.map(row => {
      const pId = getUUID(row.id);
      return `('${pId}', ${escape(row.nama_pengepul)}, ${escape(row.alamat)})`;
    }).join(',\n') + ';\n\n';
  }
}

fs.writeFileSync('D:/project/Bank-Sampah-BAA-Supabase/seed_uuid.sql', sql);
console.log('Seed SQL with UUID generated.');
