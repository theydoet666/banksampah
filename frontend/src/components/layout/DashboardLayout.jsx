import { useState, createContext, useContext, Suspense } from 'react';
import Sidebar, { BottomNav } from './Sidebar.jsx';
import TopBar from './TopBar.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { UnitProvider } from '../../context/UnitContext.jsx';
import Toast, { useToast } from '../ui/Toast.jsx';
import Loading from '../ui/Loading.jsx';
import ChangePasswordModal from '../auth/ChangePasswordModal.jsx';

const ToastContext = createContext(null);
export function useToastContext() { return useContext(ToastContext); }

export default function DashboardLayout({
  children,
  title,
  showUnitSelector,
}) {
  const { user, isAuthenticated, loading } = useAuth();
  const { toast, show, hide } = useToast();
  const [showPasswordModal, setShowPasswordModal] = useState(false);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-surface">
        <svg className="animate-spin h-8 w-8 text-primary" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
        </svg>
      </div>
    );
  }

  if (!isAuthenticated) return children;

  return (
    <UnitProvider>
      <ToastContext.Provider value={{ showToast: show }}>
        <div className="h-screen flex overflow-hidden bg-surface">
          <Sidebar />

          <div className="flex-1 flex flex-col min-w-0 lg:ml-[280px] h-screen overflow-hidden">
            <TopBar
              title={title}
              showUnitSelector={showUnitSelector}
              onPasswordChanged={() => show('Kata sandi berhasil diperbarui!', 'success')}
            />

            <main className="flex-1 overflow-y-auto bg-surface-bright">
              {/* Security Warning Banner when must_change_password is true */}
              {user?.must_change_password && (
                <div className="bg-amber-500/15 border-b border-amber-500/30 px-6 py-3.5">
                  <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className="material-symbols-outlined text-amber-600 dark:text-amber-400 text-[24px] flex-shrink-0 animate-bounce">
                        warning
                      </span>
                      <div>
                        <p className="text-body-md font-semibold text-amber-900 dark:text-amber-200 leading-tight">
                          Perhatian Keamanan: Anda Masih Menggunakan Password Sementara
                        </p>
                        <p className="text-label-sm text-amber-800/80 dark:text-amber-300/80 mt-0.5">
                          Demi keamanan akun dan data bank sampah, silakan buat kata sandi baru pribadi Anda.
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => setShowPasswordModal(true)}
                      className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-label-sm font-semibold transition-all shadow-sm flex items-center gap-1.5 flex-shrink-0 active:scale-[0.98]"
                    >
                      <span className="material-symbols-outlined text-[16px]">lock_reset</span>
                      Ganti Password Sekarang
                    </button>
                  </div>
                </div>
              )}

              <div className="p-6 lg:p-8 max-w-7xl mx-auto w-full pb-24 lg:pb-8">
                <Suspense fallback={<Loading className="min-h-[400px]" />}>
                  {children}
                </Suspense>
              </div>
            </main>
          </div>

          <BottomNav />
          <Toast {...toast} onClose={hide} />

          {/* Modal Ganti Password dari banner */}
          <ChangePasswordModal
            open={showPasswordModal}
            onClose={() => setShowPasswordModal(false)}
            forced={false}
            onSuccess={(msg) => {
              setShowPasswordModal(false);
              show(msg || 'Kata sandi berhasil diperbarui!', 'success');
            }}
          />
        </div>
      </ToastContext.Provider>
    </UnitProvider>
  );
}
