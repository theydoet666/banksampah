const XLSX = require('xlsx');
const fs = require('fs');

const wb = XLSX.readFile('D:/project/Bank-Sampah-BAA-Supabase/App_Bank_Sampah_BAA.xlsx');

const escape = (str) => typeof str === 'string' ? `'` + str.replace(/'/g, `''`) + `'` : str;

function generate(sheetName, tableName) {
  if (!wb.Sheets[sheetName]) return '';
  const data = XLSX.utils.sheet_to_json(wb.Sheets[sheetName]);
  if(!data.length) return '';
  
  // Convert JS date/number back to ISO string for date columns if needed, but the basic JSON format might just work for strings.
  const keys = Object.keys(data[0]);
  let sql = `-- ${tableName}\nINSERT INTO ${tableName} (${keys.join(', ')}) VALUES\n`;
  sql += data.map(row => {
    return `(${keys.map(k => {
      let v = row[k];
      if (v === null || v === undefined) return 'NULL';
      
      // Basic formatting for dates (if it's a number and Excel date, we might need handling, but strings are fine)
      return escape(v);
    }).join(', ')})`;
  }).join(',\n') + ';\n\n';
  return sql;
}

let out = '';
out += generate('Units', 'units');
out += generate('Users', 'users');
out += generate('KategoriSampah', 'kategori_sampah');
out += generate('JenisSampah', 'jenis_sampah');
out += generate('HargaBeli', 'harga_beli');
out += generate('HargaJual', 'harga_jual');
out += generate('Pengepul', 'pengepul');

fs.writeFileSync('D:/project/Bank-Sampah-BAA-Supabase/seed.sql', out);
console.log('Seed SQL generated.');
