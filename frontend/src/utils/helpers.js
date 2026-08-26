export function formatCurrency(amount) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatNumber(amount) {
  return new Intl.NumberFormat('id-ID').format(amount);
}

export function formatDate(dateString) {
  if (!dateString) return '-';
  var d = new Date(dateString);
  if (isNaN(d.getTime())) return '-';
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(d);
}

export function formatDateTime(dateString) {
  if (!dateString) return '-';
  var d = new Date(dateString);
  if (isNaN(d.getTime())) return '-';
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d);
}

export function classNames(...classes) {
  return classes.filter(Boolean).join(' ');
}

export const ROLE_LABELS = {
  super_admin: 'Super Admin',
  petugas: 'Petugas',
  operator: 'Operator/Manager',
};

export const STATUS_LABELS = {
  menunggu_persetujuan: 'Menunggu Persetujuan',
  disetujui: 'Disetujui',
  ditolak: 'Ditolak',
  selesai: 'Selesai',
  dibatalkan: 'Dibatalkan',
  aktif: 'Aktif',
  nonaktif: 'Nonaktif',
};
