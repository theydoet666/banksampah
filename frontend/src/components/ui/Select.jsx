import { classNames } from '../../utils/helpers.js';

export default function Select({
  label,
  options = [],
  value,
  onChange,
  error,
  placeholder = 'Pilih...',
  className,
  containerClassName,
}) {
  return (
    <div className={classNames('flex flex-col gap-1', containerClassName)}>
      {label && <label className="font-label-sm text-label-sm text-on-surface-variant">{label}</label>}
      <div className="relative">
        <select
          value={value || ''}
          onChange={(e) => onChange?.(e.target.value)}
          className={classNames(
            'appearance-none w-full bg-surface border rounded-lg font-body-md text-body-md text-on-surface placeholder:text-outline transition-all',
            'focus:outline-none focus:ring-2 focus:ring-primary-container focus:border-transparent',
            error ? 'border-danger' : 'border-outline-variant',
            'pl-4 pr-10 py-3',
            className,
          )}
        >
          <option value="" disabled>{placeholder}</option>
          {options.map((opt, idx) => (
            <option key={opt.value || opt.id || idx} value={opt.value || opt.id}>
              {opt.label || opt.name || opt.nama}
            </option>
          ))}
        </select>
        <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-on-surface-variant">
          <span className="material-symbols-outlined text-[20px]">expand_more</span>
        </div>
      </div>
      {error && <p className="text-label-sm text-danger">{error}</p>}
    </div>
  );
}
