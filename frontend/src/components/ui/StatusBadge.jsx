import { classNames } from '../../utils/helpers.js';

const statusConfig = {
  menunggu_persetujuan: { label: 'Menunggu Persetujuan', className: 'bg-warning/10 text-warning border-warning/20' },
  disetujui: { label: 'Disetujui', className: 'bg-success/10 text-success border-success/20' },
  ditolak: { label: 'Ditolak', className: 'bg-error/10 text-danger border-danger/20' },
  selesai: { label: 'Selesai', className: 'bg-success/10 text-success border-success/20' },
  dibatalkan: { label: 'Dibatalkan', className: 'bg-neutral-100 text-on-surface-variant border-outline-variant' },
  aktif: { label: 'Aktif', className: 'bg-success/10 text-success border-success/20' },
  nonaktif: { label: 'Nonaktif', className: 'bg-neutral-100 text-on-surface-variant border-outline-variant' },
  pending: { label: 'Pending', className: 'bg-warning/10 text-warning border-warning/20' },
};

export default function StatusBadge({ status, className }) {
  const config = statusConfig[status] || { label: status, className: 'bg-neutral-100 text-on-surface-variant' };

  return (
    <span
      className={classNames(
        'inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-label-sm text-label-sm border',
        config.className,
        className,
      )}
    >
      {status === 'menunggu_persetujuan' && <span className="w-1.5 h-1.5 rounded-full bg-warning" />}
      {status === 'disetujui' && <span className="w-1.5 h-1.5 rounded-full bg-success" />}
      {status === 'ditolak' && <span className="w-1.5 h-1.5 rounded-full bg-danger" />}
      {config.label}
    </span>
  );
}
