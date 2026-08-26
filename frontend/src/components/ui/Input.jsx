import { forwardRef } from 'react';
import { classNames } from '../../utils/helpers.js';

const Input = forwardRef(({
  label,
  error,
  hint,
  icon,
  iconRight,
  type = 'text',
  inputClassName,
  inputMode,
  containerClassName,
  value,
  ...props
}, ref) => {
  return (
    <div className={classNames('flex flex-col gap-1', containerClassName)}>
      {label && (
        <label className="font-label-sm text-label-sm text-on-surface-variant">
          {label}
        </label>
      )}
      <div className="relative">
        {icon && (
          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-outline text-[20px]">
            {icon}
          </span>
        )}
        <input
          ref={ref}
          type={type}
          inputMode={inputMode}
          value={value === null ? '' : value}
          className={classNames(
            'w-full bg-surface border rounded-lg font-body-md text-body-md text-on-surface placeholder:text-outline transition-all',
            'focus:outline-none focus:ring-2 focus:ring-primary-container focus:border-transparent',
            error ? 'border-danger' : 'border-outline-variant',
            icon ? 'pl-10' : 'pl-4',
            iconRight ? 'pr-10' : 'pr-4',
            'py-3',
            inputClassName,
          )}
          {...props}
        />
        {iconRight && (
          <span className="material-symbols-outlined absolute right-3 top-1/2 -translate-y-1/2 text-outline text-[20px]">
            {iconRight}
          </span>
        )}
      </div>
      {error && <p className="text-label-sm text-danger">{error}</p>}
      {hint && !error && <p className="text-label-sm text-on-surface-variant">{hint}</p>}
    </div>
  );
});

Input.displayName = 'Input';

export default Input;
