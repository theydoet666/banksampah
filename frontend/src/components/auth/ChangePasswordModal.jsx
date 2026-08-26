import { useState } from 'react';
import { useAuth } from '../../context/AuthContext.jsx';
import Button from '../ui/Button.jsx';

export default function ChangePasswordModal({ open, onClose, forced = false, onSuccess }) {
  const { updateUserPassword } = useAuth();

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!open) return null;

  const isMinLength = newPassword.length >= 6;
  const isMatch = newPassword === confirmPassword && confirmPassword.length > 0;
  const canSubmit = isMinLength && isMatch && !loading;

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (newPassword.length < 6) {
      setError('Kata sandi baru minimal harus 6 karakter.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('Konfirmasi kata sandi tidak cocok.');
      return;
    }

    setLoading(true);
    try {
      await updateUserPassword(newPassword);
      setNewPassword('');
      setConfirmPassword('');
      if (onSuccess) onSuccess('Kata sandi berhasil diperbarui!');
      if (onClose) onClose();
    } catch (err) {
      setError(err.message || 'Gagal memperbarui kata sandi. Silakan coba lagi.');
    } finally {
      setLoading(false);
    }
  }

  function handleClose() {
    if (forced) return; // Cannot close if forced
    setError('');
    setNewPassword('');
    setConfirmPassword('');
    if (onClose) onClose();
  }

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-sm transition-opacity"
        onClick={handleClose}
      />

      <div className="relative bg-surface rounded-2xl shadow-2xl w-full max-w-md overflow-hidden border border-outline-variant/60 animate-scale-up">
        {/* Header bar */}
        <div className="p-6 border-b border-outline-variant/60 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary-light flex items-center justify-center text-primary">
              <span className="material-symbols-outlined text-[24px]">lock_reset</span>
            </div>
            <div>
              <h3 className="font-headline text-headline-md text-on-surface">
                {forced ? 'Wajib Ganti Kata Sandi' : 'Ganti Kata Sandi'}
              </h3>
              <p className="text-label-sm text-on-surface-variant">
                {forced ? 'Demi keamanan akun Anda' : 'Perbarui kata sandi login Anda'}
              </p>
            </div>
          </div>
          {!forced && (
            <button
              type="button"
              onClick={handleClose}
              className="p-1.5 hover:bg-surface-container-low rounded-lg text-on-surface-variant transition-colors"
            >
              <span className="material-symbols-outlined text-[20px]">close</span>
            </button>
          )}
        </div>

        {/* Warning Banner for Forced Change */}
        {forced && (
          <div className="mx-6 mt-6 p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-start gap-3 text-amber-900 dark:text-amber-200">
            <span className="material-symbols-outlined text-[22px] text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5">
              shield_lock
            </span>
            <div className="text-label-sm leading-relaxed">
              <p className="font-semibold text-amber-700 dark:text-amber-300">
                Kata Sandi Sementara Terdeteksi
              </p>
              <p className="text-on-surface-variant mt-0.5">
                Akun Anda saat ini masih menggunakan kata sandi sementara dari administrator. Silakan buat kata sandi baru pribadi Anda untuk melanjutkan.
              </p>
            </div>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="flex items-center gap-2 p-3 bg-danger/10 border border-danger/30 rounded-xl text-danger text-label-sm">
              <span className="material-symbols-outlined text-[18px]">error</span>
              <span>{error}</span>
            </div>
          )}

          {/* New Password */}
          <div>
            <label className="block font-label-sm text-label-sm text-on-surface-variant mb-1.5">
              Kata Sandi Baru
            </label>
            <div className="relative">
              <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-outline text-[20px]">
                lock
              </span>
              <input
                type={showNewPassword ? 'text' : 'password'}
                placeholder="Masukkan kata sandi baru (min. 6 karakter)"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
                className="w-full pl-10 pr-10 py-3 bg-background border border-outline-variant rounded-xl font-body-md text-body-md text-on-surface placeholder:text-outline focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
              />
              <button
                type="button"
                onClick={() => setShowNewPassword(!showNewPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-outline hover:text-on-surface transition-colors"
              >
                <span className="material-symbols-outlined text-[20px]">
                  {showNewPassword ? 'visibility_off' : 'visibility'}
                </span>
              </button>
            </div>
          </div>

          {/* Confirm Password */}
          <div>
            <label className="block font-label-sm text-label-sm text-on-surface-variant mb-1.5">
              Konfirmasi Kata Sandi Baru
            </label>
            <div className="relative">
              <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-outline text-[20px]">
                lock_clock
              </span>
              <input
                type={showConfirmPassword ? 'text' : 'password'}
                placeholder="Ulangi kata sandi baru"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                className="w-full pl-10 pr-10 py-3 bg-background border border-outline-variant rounded-xl font-body-md text-body-md text-on-surface placeholder:text-outline focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-outline hover:text-on-surface transition-colors"
              >
                <span className="material-symbols-outlined text-[20px]">
                  {showConfirmPassword ? 'visibility_off' : 'visibility'}
                </span>
              </button>
            </div>
          </div>

          {/* Validation Checklist */}
          <div className="p-3 bg-surface-container-low rounded-xl border border-outline-variant/60 space-y-1.5">
            <div className="flex items-center gap-2 text-[12px]">
              <span className={`material-symbols-outlined text-[16px] ${isMinLength ? 'text-primary' : 'text-outline'}`}>
                {isMinLength ? 'check_circle' : 'radio_button_unchecked'}
              </span>
              <span className={isMinLength ? 'text-on-surface font-medium' : 'text-on-surface-variant'}>
                Minimal 6 karakter
              </span>
            </div>
            <div className="flex items-center gap-2 text-[12px]">
              <span className={`material-symbols-outlined text-[16px] ${isMatch ? 'text-primary' : 'text-outline'}`}>
                {isMatch ? 'check_circle' : 'radio_button_unchecked'}
              </span>
              <span className={isMatch ? 'text-on-surface font-medium' : 'text-on-surface-variant'}>
                Konfirmasi kata sandi cocok
              </span>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-3 pt-3">
            {!forced && (
              <Button type="button" variant="outline" onClick={handleClose}>
                Batal
              </Button>
            )}
            <Button
              type="submit"
              icon="check"
              loading={loading}
              disabled={!canSubmit}
              className={forced ? 'w-full' : ''}
            >
              Simpan Kata Sandi
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
