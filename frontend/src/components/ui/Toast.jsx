import { useState, useEffect, useCallback } from 'react';
import { classNames } from '../../utils/helpers.js';

export default function Toast({ message, type = 'success', open, onClose, duration = 3000 }) {
  useEffect(() => {
    if (open) {
      const timer = setTimeout(onClose, duration);
      return () => clearTimeout(timer);
    }
  }, [open, onClose, duration]);

  if (!open) return null;

  const icons = { success: 'check_circle', error: 'error', warning: 'warning', info: 'info' };
  const colors = {
    success: 'bg-success text-white',
    error: 'bg-danger text-white',
    warning: 'bg-warning text-white',
    info: 'bg-primary-container text-on-primary',
  };

  return (
    <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[200] animate-[slideUp_0.3s_ease-out]">
      <div className={classNames('flex items-center gap-3 px-6 py-3 rounded-xl shadow-lg', colors[type])}>
        <span className="material-symbols-outlined text-[20px]">{icons[type]}</span>
        <span className="font-body-md text-body-md">{message}</span>
      </div>
    </div>
  );
}

export function useToast() {
  const [toast, setToast] = useState({ open: false, message: '', type: 'success' });

  const show = useCallback((message, type = 'success') => {
    setToast({ open: true, message, type });
  }, []);

  const hide = useCallback(() => {
    setToast((prev) => ({ ...prev, open: false }));
  }, []);

  return { toast, show, hide };
}
