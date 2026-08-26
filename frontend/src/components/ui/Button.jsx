import { classNames } from '../../utils/helpers.js';

const variants = {
  primary: 'bg-primary-container text-on-primary hover:bg-primary active:bg-primary shadow-sm',
  secondary: 'border border-primary-container text-primary-container hover:bg-primary-light active:bg-primary-light',
  destructive: 'bg-danger text-white hover:bg-red-600 active:bg-red-700 shadow-sm',
  outline: 'border border-outline-variant text-on-surface-variant hover:bg-surface-container-low',
  ghost: 'text-on-surface-variant hover:bg-surface-container-low',
  success: 'bg-success text-white hover:bg-green-600 active:bg-green-700 shadow-sm',
};

const sizes = {
  sm: 'px-3 py-1.5 text-label-sm',
  md: 'px-4 py-2.5 text-body-md',
  lg: 'px-6 py-3 text-body-lg',
  xl: 'px-8 py-4 text-body-lg',
};

export default function Button({
  children,
  variant = 'primary',
  size = 'md',
  icon,
  className,
  disabled,
  loading,
  fullWidth,
  ...props
}) {
  return (
    <button
      className={classNames(
        'inline-flex items-center justify-center gap-2 rounded-lg font-semibold transition-all duration-200',
        'active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none',
        variants[variant],
        sizes[size],
        fullWidth && 'w-full',
        className,
      )}
      disabled={disabled || loading}
      {...props}
    >
      {loading ? (
        <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
        </svg>
      ) : icon ? (
        <span className="material-symbols-outlined text-[20px]">{icon}</span>
      ) : null}
      {children}
    </button>
  );
}
