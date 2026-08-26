import { classNames } from '../../utils/helpers.js';

export default function Card({ children, className, padding = true, hover, onClick }) {
  return (
    <div
      onClick={onClick}
      className={classNames(
        'bg-white rounded-xl border border-outline-variant',
        padding && 'p-6',
        hover && 'hover:border-primary-container/30 hover:shadow-[0_4px_20px_-4px_rgba(0,0,0,0.05)] transition-all cursor-pointer',
        className,
      )}
    >
      {children}
    </div>
  );
}

export function StatCard({ icon, label, value, subtext, color = 'primary', onClick }) {
  const colorMap = {
    primary: 'bg-primary-light text-primary-container',
    warning: 'bg-warning/10 text-warning',
    success: 'bg-success/10 text-success',
    danger: 'bg-error/10 text-danger',
    secondary: 'bg-orange-50 text-secondary',
  };

  return (
    <Card onClick={onClick} hover={!!onClick} className="flex items-center gap-4">
      {icon && (
        <div className={classNames('w-12 h-12 rounded-full flex items-center justify-center shrink-0', colorMap[color])}>
          <span className="material-symbols-outlined text-[24px]">{icon}</span>
        </div>
      )}
      <div className="flex-1 min-w-0">
        <p className="text-label-sm text-on-surface-variant">{label}</p>
        <p className="text-headline-md font-headline text-on-surface mt-0.5 truncate">{value}</p>
        {subtext && <p className="text-label-sm text-on-surface-variant mt-1">{subtext}</p>}
      </div>
    </Card>
  );
}
