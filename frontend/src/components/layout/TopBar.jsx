import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext.jsx';
import { useLocation, useNavigate } from 'react-router-dom';
import UnitSelector from '../ui/UnitSelector.jsx';
import ChangePasswordModal from '../auth/ChangePasswordModal.jsx';
import { supabase } from '../../services/supabaseClient.js';

const roleLabels = {
  super_admin: 'Super Admin',
  petugas: 'Petugas',
  operator: 'Operator/Manager',
};

export default function TopBar({ title, showUnitSelector, onPasswordChanged }) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const isDashboard = location.pathname === '/dashboard';

  const [systemName, setSystemName] = useState('Bala Aga Asri');
  const [pendingCount, setPendingCount] = useState(0);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);

  useEffect(() => {
    supabase.from('system_settings').select('nama_sistem').limit(1).single().then(({ data }) => {
      if (data?.nama_sistem) setSystemName(data.nama_sistem);
    }).catch(() => {});
  }, []);

  useEffect(() => {
    if (user?.role !== 'operator') return;

    async function fetchCount() {
      const { count } = await supabase
        .from('pengajuan_penarikan')
        .select('id', { count: 'exact', head: true })
        .eq('status', 'menunggu_persetujuan');
      setPendingCount(count || 0);
    }

    fetchCount();

    const channel = supabase
      .channel('badge-notif-topbar')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'pengajuan_penarikan' }, () => fetchCount())
      .subscribe();

    return () => supabase.removeChannel(channel);
  }, [user?.role]);

  const defaultTitle = 'Bank Sampah ' + systemName;

  return (
    <header className="sticky top-0 z-40 bg-surface border-b border-outline-variant flex justify-between items-center px-6 py-3 h-16">
      <div className="flex items-center gap-4 min-w-0">
        <h1 className="font-headline text-headline-md font-bold text-primary hidden lg:block truncate">
          {isDashboard ? defaultTitle : title || systemName}
        </h1>
        <span className="lg:hidden font-headline text-headline-md font-bold text-primary truncate">
          {title || systemName}
        </span>
      </div>

      <div className="flex items-center gap-4 ml-auto">
        {showUnitSelector && user?.role !== 'petugas' && (
          <div className="hidden sm:block w-48">
            <UnitSelector />
          </div>
        )}

        {user?.role === 'operator' && (
          <button
            onClick={() => navigate('/penarikan/approval')}
            className="relative p-2 rounded-full hover:bg-primary-light text-on-surface-variant transition-colors"
          >
            <span className="material-symbols-outlined">notifications</span>
            {pendingCount > 0 && (
              <span className="absolute top-1 right-1 min-w-4 h-4 px-1 flex items-center justify-center rounded-full bg-danger text-white text-[9px] font-bold">
                {pendingCount}
              </span>
            )}
          </button>
        )}

        <button
          onClick={logout}
          title="Keluar"
          className="lg:hidden p-2 rounded-full hover:bg-error-container text-on-surface-variant hover:text-on-error-container transition-colors"
        >
          <span className="material-symbols-outlined text-[20px]">logout</span>
        </button>

        <div className="relative">
          <button
            onClick={() => setUserMenuOpen(!userMenuOpen)}
            className="flex items-center gap-2 pl-4 border-l border-outline-variant hover:opacity-80 transition-opacity focus:outline-none"
            aria-expanded={userMenuOpen}
          >
            <div className="w-8 h-8 rounded-full bg-primary-light flex items-center justify-center text-primary-container relative">
              <span className="material-symbols-outlined filled text-[18px]">person</span>
              {user?.must_change_password && (
                <span className="absolute -top-0.5 -right-0.5 w-3 h-3 bg-amber-500 rounded-full border-2 border-surface animate-pulse" title="Perlu ganti kata sandi" />
              )}
            </div>
            <div className="hidden md:block text-left">
              <p className="text-body-md font-semibold text-on-surface leading-tight flex items-center gap-1.5">
                <span>{user?.nama}</span>
                <span className="material-symbols-outlined text-[16px] text-on-surface-variant">
                  {userMenuOpen ? 'expand_less' : 'expand_more'}
                </span>
              </p>
              <p className="text-label-sm text-on-surface-variant">{roleLabels[user?.role]}</p>
            </div>
          </button>

          {/* User Dropdown Menu */}
          {userMenuOpen && (
            <>
              <div
                className="fixed inset-0 z-40"
                onClick={() => setUserMenuOpen(false)}
              />
              <div className="absolute right-0 mt-2 w-64 bg-surface rounded-2xl shadow-xl border border-outline-variant/60 py-2 z-50 animate-scale-up">
                <div className="px-4 py-3 border-b border-outline-variant/40">
                  <p className="text-body-md font-semibold text-on-surface truncate">{user?.nama}</p>
                  <p className="text-label-sm text-on-surface-variant truncate">{user?.email}</p>
                  <div className="mt-1.5 flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-primary-light text-primary">
                      {roleLabels[user?.role]}
                    </span>
                    {user?.unit_name && (
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-surface-container-high text-on-surface-variant truncate max-w-[120px]">
                        {user.unit_name}
                      </span>
                    )}
                  </div>
                </div>

                {user?.must_change_password && (
                  <div className="mx-2 my-2 p-2.5 bg-amber-500/10 rounded-xl border border-amber-500/20 text-amber-800 dark:text-amber-300 text-[12px]">
                    <div className="flex items-center gap-1.5 font-semibold">
                      <span className="material-symbols-outlined text-[16px]">warning</span>
                      <span>Password Sementara</span>
                    </div>
                    <p className="text-on-surface-variant text-[11px] mt-0.5">
                      Ganti kata sandi demi keamanan akun Anda.
                    </p>
                  </div>
                )}

                <div className="py-1">
                  <button
                    onClick={() => {
                      setUserMenuOpen(false);
                      setShowPasswordModal(true);
                    }}
                    className="w-full flex items-center gap-3 px-4 py-2.5 text-label-sm text-on-surface hover:bg-surface-container-low transition-colors text-left"
                  >
                    <span className="material-symbols-outlined text-[18px] text-primary">lock_reset</span>
                    <span>Ganti Kata Sandi</span>
                  </button>

                  <button
                    onClick={() => {
                      setUserMenuOpen(false);
                      logout();
                    }}
                    className="w-full flex items-center gap-3 px-4 py-2.5 text-label-sm text-danger hover:bg-error-container/30 transition-colors text-left border-t border-outline-variant/40 mt-1"
                  >
                    <span className="material-symbols-outlined text-[18px]">logout</span>
                    <span>Keluar</span>
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Modal Ganti Password */}
      <ChangePasswordModal
        open={showPasswordModal}
        onClose={() => setShowPasswordModal(false)}
        onSuccess={() => {
          setShowPasswordModal(false);
          if (onPasswordChanged) onPasswordChanged();
        }}
      />
    </header>
  );
}
