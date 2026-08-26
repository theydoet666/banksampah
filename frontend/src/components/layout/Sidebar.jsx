import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext.jsx';
import { useNavigate, useLocation } from 'react-router-dom';
import { classNames } from '../../utils/helpers.js';
import { supabase } from '../../services/supabaseClient.js';
import ChangePasswordModal from '../auth/ChangePasswordModal.jsx';

const menus = {
  super_admin: [
    { icon: 'dashboard', label: 'Dashboard', path: '/dashboard' },
    { icon: 'business', label: 'Unit', path: '/master-data/unit' },
    { icon: 'people', label: 'Pengguna', path: '/master-data/pengguna' },
    { icon: 'category', label: 'Kategori & Jenis Sampah', path: '/master-data/kategori-jenis' },
    { icon: 'payments', label: 'Harga', path: '/master-data/harga' },
    { icon: 'groups', label: 'Nasabah', path: '/nasabah' },
    { icon: 'receipt_long', label: 'Transaksi Beli', path: '/transaksi-beli' },
    { icon: 'sell', label: 'Transaksi Jual', path: '/transaksi-jual' },
    { icon: 'local_shipping', label: 'Pengepul', path: '/master-data/pengepul' },
    { icon: 'account_balance_wallet', label: 'Penarikan', path: '/penarikan' },
    { icon: 'assessment', label: 'Laporan', path: '/laporan' },
    { icon: 'settings', label: 'Pengaturan', path: '/pengaturan' },
  ],
  petugas: [
    { icon: 'dashboard', label: 'Dashboard', path: '/dashboard' },
    { icon: 'receipt_long', label: 'Transaksi Beli', path: '/transaksi-beli' },
    { icon: 'groups', label: 'Nasabah', path: '/nasabah' },
    { icon: 'account_balance_wallet', label: 'Ajukan Penarikan', path: '/penarikan' },
    { icon: 'history_edu', label: 'Status Pengajuan', path: '/penarikan/status' },
  ],
  operator: [
    { icon: 'dashboard', label: 'Dashboard', path: '/dashboard' },
    { icon: 'sell', label: 'Transaksi Jual', path: '/transaksi-jual' },
    { icon: 'fact_check', label: 'Approval', path: '/penarikan/approval', badge: true },
    { icon: 'local_shipping', label: 'Pengepul', path: '/master-data/pengepul' },
    { icon: 'assessment', label: 'Laporan', path: '/laporan' },
    { icon: 'bar_chart', label: 'Perbandingan Unit', path: '/laporan/perbandingan' },
    { icon: 'groups', label: 'Nasabah', path: '/nasabah' },
  ],
};

const bottomNavMenus = {
  super_admin: [
    { icon: 'dashboard', label: 'Beranda', path: '/dashboard' },
    { icon: 'groups', label: 'Nasabah', path: '/nasabah' },
    { icon: 'receipt_long', label: 'Transaksi', path: '/transaksi-beli' },
    { icon: 'assessment', label: 'Laporan', path: '/laporan' },
    { icon: 'menu', label: 'Lainnya', path: 'more' },
  ],
  petugas: [
    { icon: 'home', label: 'Home', path: '/dashboard' },
    { icon: 'add_box', label: 'Transaksi', path: '/transaksi-beli' },
    { icon: 'person_search', label: 'Nasabah', path: '/nasabah' },
    { icon: 'account_balance_wallet', label: 'Tarik', path: '/penarikan' },
    { icon: 'assignment_turned_in', label: 'Status', path: '/penarikan/status' },
  ],
  operator: [
    { icon: 'dashboard', label: 'Beranda', path: '/dashboard' },
    { icon: 'sell', label: 'Jual', path: '/transaksi-jual' },
    { icon: 'fact_check', label: 'Approval', path: '/penarikan/approval', badge: true },
    { icon: 'assessment', label: 'Laporan', path: '/laporan' },
    { icon: 'person', label: 'Nasabah', path: '/nasabah' },
  ],
};

const moreMenus = {
  super_admin: [
    { icon: 'business', label: 'Unit', path: '/master-data/unit' },
    { icon: 'people', label: 'Pengguna', path: '/master-data/pengguna' },
    { icon: 'category', label: 'Kategori & Jenis Sampah', path: '/master-data/kategori-jenis' },
    { icon: 'payments', label: 'Harga', path: '/master-data/harga' },
    { icon: 'sell', label: 'Transaksi Jual', path: '/transaksi-jual' },
    { icon: 'local_shipping', label: 'Pengepul', path: '/master-data/pengepul' },
    { icon: 'account_balance_wallet', label: 'Penarikan', path: '/penarikan' },
    { icon: 'settings', label: 'Pengaturan', path: '/pengaturan' },
  ],
  petugas: [],
  operator: [
    { icon: 'local_shipping', label: 'Pengepul', path: '/master-data/pengepul' },
    { icon: 'bar_chart', label: 'Perbandingan Unit', path: '/laporan/perbandingan' },
  ],
};

const roleLabels = {
  super_admin: { subtitle: 'Super Admin', btnLabel: 'Input Transaksi', btnPath: '/transaksi-beli' },
  petugas: { subtitle: 'Petugas Lapangan', btnLabel: 'Input Transaksi', btnPath: '/transaksi-beli' },
  operator: { subtitle: 'Operator/Manager', btnLabel: 'Transaksi Jual Baru', btnPath: '/transaksi-jual' },
};

function usePendingApprovalCount(role, channelName) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (role !== 'operator') return;

    async function fetchCount() {
      const { count: c } = await supabase
        .from('pengajuan_penarikan')
        .select('id', { count: 'exact', head: true })
        .eq('status', 'menunggu_persetujuan');
      setCount(c || 0);
    }

    fetchCount();

    const channel = supabase
      .channel(channelName)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'pengajuan_penarikan' }, () => fetchCount())
      .subscribe();

    return () => supabase.removeChannel(channel);
  }, [role, channelName]);

  return count;
}

export default function Sidebar() {
  const { user, isPetugas, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const role = user?.role;
  const items = menus[role] || [];
  const roleCfg = roleLabels[role] || {};
  const pendingCount = usePendingApprovalCount(role, 'badge-approval-sidebar');

  const [systemName, setSystemName] = useState('Bala Aga Asri');
  const [logoUrl, setLogoUrl] = useState('');

  useEffect(() => {
    supabase.from('system_settings').select('*').limit(1).single().then(({ data }) => {
      if (data) {
        if (data.nama_sistem) setSystemName(data.nama_sistem);
        if (data.logo_url) setLogoUrl(data.logo_url);
      }
    }).catch(() => {});
  }, []);

  return (
    <aside className="fixed left-0 top-0 h-screen w-[280px] hidden lg:flex flex-col bg-surface-container py-8 z-50 border-r border-outline-variant">
      <div className="px-6 mb-8 flex flex-col items-center">
        <div className="w-24 h-24 mb-4 rounded-full bg-primary-light border border-outline-variant/40 flex items-center justify-center overflow-hidden">
          {logoUrl ? (
            <img src={logoUrl} alt={systemName} className="w-full h-full object-cover" />
          ) : (
            <span className="material-symbols-outlined text-[48px] text-primary-container">recycling</span>
          )}
        </div>
        <h2 className="font-headline text-headline-md font-bold text-primary text-center">
          {isPetugas ? (user?.unit_name || 'Unit') : systemName}
        </h2>
        <p className="font-label-sm text-label-sm text-on-surface-variant mt-1">{roleCfg.subtitle}</p>
      </div>

      <nav className="flex-1 px-2 space-y-1">
        {items.map((item) => {
          const isActive = location.pathname === item.path;
          return (
            <button
              key={item.path}
              onClick={() => navigate(item.path)}
              className={classNames(
                'flex items-center gap-3 w-full px-4 py-3 mx-2 rounded-lg transition-all duration-150 text-left',
                isActive
                  ? 'bg-primary text-on-primary shadow-sm'
                  : 'text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface',
              )}
            >
              <span className={classNames('material-symbols-outlined text-[20px]', isActive && 'filled')}>
                {item.icon}
              </span>
              <span className="font-label-sm text-label-sm">{item.label}</span>
              {item.badge && pendingCount > 0 && (
                <span className="ml-auto bg-warning text-white text-[9px] font-bold h-5 min-w-5 flex items-center justify-center rounded-full px-1.5">
                  {pendingCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="px-4 mt-auto space-y-3">
        <button
          onClick={() => navigate(roleCfg.btnPath)}
          className="w-full bg-primary text-on-primary py-3 rounded-lg font-label-sm text-label-sm flex items-center justify-center gap-2 hover:bg-primary/90 transition-colors shadow-sm"
        >
          <span className="material-symbols-outlined text-[18px]">add</span>
          {roleCfg.btnLabel}
        </button>
        <button
          onClick={logout}
          className="w-full flex items-center justify-center gap-2 py-2.5 border border-outline-variant rounded-lg text-on-surface-variant hover:bg-error-container hover:text-on-error-container hover:border-error transition-colors font-label-sm text-label-sm"
        >
          <span className="material-symbols-outlined text-[16px]">logout</span>
          Keluar
        </button>
        <div className="pt-4 border-t border-outline-variant/40 text-center">
          <p className="text-[10px] text-on-surface-variant leading-relaxed">
            © 2026 Bank Sampah Bala Aga Asri
          </p>
          <p className="text-[9px] text-on-surface-variant/70 mt-0.5">
            Sistem Informasi Bank Sampah v1.0
          </p>
        </div>
      </div>
    </aside>
  );
}

export function BottomNav() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const role = user?.role;
  const items = bottomNavMenus[role] || [];
  const overflowItems = moreMenus[role] || [];
  const pendingCount = usePendingApprovalCount(role, 'badge-approval-bottomnav');
  const [moreOpen, setMoreOpen] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);

  return (
    <>
      <nav className="fixed bottom-0 left-0 w-full lg:hidden z-50 bg-surface border-t border-outline-variant shadow-[0_-1px_3px_rgba(0,0,0,0.05)] rounded-t-xl">
        <div className="flex justify-around items-center h-16 px-2 pb-safe">
          {items.map((item) => {
            const isMore = item.path === 'more';
            const isActive = !isMore && location.pathname === item.path;
            return (
              <button
                key={item.path}
                onClick={() => (isMore ? setMoreOpen(true) : navigate(item.path))}
                className={classNames(
                  'flex flex-col items-center justify-center gap-0.5 px-3 py-1 rounded-lg transition-all duration-150 relative',
                  isActive ? 'text-primary font-bold' : 'text-on-surface-variant',
                )}
              >
                <span className={classNames('material-symbols-outlined text-[22px]', isActive && 'filled')}>
                  {item.icon}
                </span>
                <span className="text-[10px] font-semibold">{item.label}</span>
                {item.badge && pendingCount > 0 && (
                  <span className="absolute -top-0.5 right-0 bg-warning text-white text-[8px] font-bold h-4 w-4 flex items-center justify-center rounded-full">
                    {pendingCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </nav>

      {moreOpen && (
        <div className="fixed inset-0 z-[60] lg:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => setMoreOpen(false)} />
          <div className="absolute bottom-0 left-0 w-full bg-surface rounded-t-2xl border-t border-outline-variant pb-safe animate-slide-up">
            <div className="flex items-center justify-between px-5 py-4 border-b border-outline-variant">
              <p className="font-headline text-headline-sm font-bold text-on-surface">Menu Lainnya</p>
              <button
                onClick={() => setMoreOpen(false)}
                className="p-2 rounded-full hover:bg-primary-light text-on-surface-variant transition-colors"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div className="max-h-[60vh] overflow-y-auto p-2">
              {overflowItems.map((item) => (
                <button
                  key={item.path}
                  onClick={() => { setMoreOpen(false); navigate(item.path); }}
                  className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-on-surface hover:bg-primary-light transition-colors text-left"
                >
                  <span className="material-symbols-outlined text-[22px] text-primary">{item.icon}</span>
                  <span className="font-label-sm text-label-sm">{item.label}</span>
                </button>
              ))}
              <button
                onClick={() => {
                  setMoreOpen(false);
                  setShowPasswordModal(true);
                }}
                className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-on-surface hover:bg-primary-light transition-colors text-left border-t border-outline-variant/50 mt-1"
              >
                <span className="material-symbols-outlined text-[22px] text-primary">lock_reset</span>
                <span className="font-label-sm text-label-sm">Ganti Kata Sandi</span>
              </button>
              <button
                onClick={() => { setMoreOpen(false); logout(); }}
                className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-danger hover:bg-error-container transition-colors text-left border-t border-outline-variant mt-2"
              >
                <span className="material-symbols-outlined text-[22px]">logout</span>
                <span className="font-label-sm text-label-sm">Keluar</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Ganti Password Mobile */}
      <ChangePasswordModal
        open={showPasswordModal}
        onClose={() => setShowPasswordModal(false)}
        onSuccess={() => setShowPasswordModal(false)}
      />
    </>
  );
}
