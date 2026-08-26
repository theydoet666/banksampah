import { classNames } from '../../utils/helpers.js';

export default function Loading({ className, message = 'Memuat...' }) {
  return (
    <div className={classNames('flex flex-col items-center justify-center py-16', className)}>
      <svg className="animate-spin h-10 w-10 text-primary-container mb-4" viewBox="0 0 24 24">
        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
      </svg>
      <p className="text-body-md text-on-surface-variant">{message}</p>
    </div>
  );
}
