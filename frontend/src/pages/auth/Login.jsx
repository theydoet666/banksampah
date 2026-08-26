import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext.jsx';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../services/supabaseClient.js';

const demoAccounts = [
  { label: 'Super Admin', email: 'admin@gmail.com', password: 'admin123' },
  { label: 'Operator/Manager', email: 'operator@gmail.com', password: 'operator123' },
  { label: 'Petugas Pasdalem', email: 'pasdalem@gmail.com', password: 'pasdalem123' },
  { label: 'Petugas Jasri', email: 'jasri@gmail.com', password: 'jasri123' },
  { label: 'Petugas Selat', email: 'selat@gmail.com', password: 'selat123' },
  { label: 'Petugas Kebon Kelod', email: 'kebonkelod@gmail.com', password: 'kebonkelod123' },
];

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [logoUrl, setLogoUrl] = useState('');
  const [systemName, setSystemName] = useState('Bala Aga Asri');
  const [tagline, setTagline] = useState('Bank Sampah Desa Belega');
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email, password);
      navigate('/dashboard');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    supabase.from('system_settings').select('*').limit(1).maybeSingle()
      .then(({ data }) => {
        if (data) {
          if (data.nama_sistem) setSystemName(data.nama_sistem);
          if (data.tagline) setTagline(data.tagline);
          if (data.logo_url) setLogoUrl(data.logo_url);
        }
      })
      .catch(() => {});
  }, []);

  return (
    <div className="min-h-screen bg-primary-light flex flex-col items-center justify-center p-6">
      <main className="bg-surface w-full max-w-md rounded-2xl border border-outline-variant/60 overflow-hidden shadow-[0_4px_32px_rgba(0,0,0,0.04)]">
        <div className="h-1 w-full bg-secondary" />

        <div className="p-8 flex flex-col items-center">
          <div className="w-20 h-20 mb-6 rounded-full bg-primary-light border border-outline-variant/40 flex items-center justify-center overflow-hidden">
            {logoUrl ? (
              <img src={logoUrl} alt={systemName} className="w-full h-full object-cover" />
            ) : (
              <span className="material-symbols-outlined text-[40px] text-primary-container">recycling</span>
            )}
          </div>

          <div className="text-center mb-8">
            <h1 className="font-headline text-headline-lg text-primary-container mb-1">{systemName}</h1>
            <p className="font-body-md text-body-md text-on-surface-variant">{tagline}</p>
          </div>

          <form onSubmit={handleLogin} className="w-full space-y-5">
            <div>
              <label className="block font-label-sm text-label-sm text-on-surface-variant mb-1.5">
                Email
              </label>
              <div className="relative">
                <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-outline text-[20px]">
                  email
                </span>
                <input
                  type="email"
                  placeholder="Masukkan email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="w-full pl-10 pr-4 py-3 bg-background border border-outline-variant rounded-xl font-body-md text-body-md text-on-surface placeholder:text-outline focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-shadow"
                />
              </div>
            </div>

            <div>
              <label className="block font-label-sm text-label-sm text-on-surface-variant mb-1.5">
                Kata Sandi
              </label>
              <div className="relative">
                <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-outline text-[20px]">
                  lock
                </span>
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Masukkan kata sandi"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="w-full pl-10 pr-10 py-3 bg-background border border-outline-variant rounded-xl font-body-md text-body-md text-on-surface placeholder:text-outline focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-shadow"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-outline hover:text-primary-container transition-colors"
                >
                  <span className="material-symbols-outlined text-[20px]">
                    {showPassword ? 'visibility_off' : 'visibility'}
                  </span>
                </button>
              </div>
            </div>

            {error && (
              <div className="flex items-center gap-2 p-3 bg-error-container/50 rounded-lg text-on-error-container text-label-sm">
                <span className="material-symbols-outlined text-[16px]">error</span>
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-primary-container text-on-primary py-3 rounded-xl font-label-sm text-label-sm hover:bg-primary transition-colors active:scale-[0.99] flex items-center justify-center gap-2 shadow-sm disabled:opacity-60"
            >
              {loading ? (
                <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
              ) : (
                <>
                  <span className="material-symbols-outlined filled text-[18px]">login</span>
                  MASUK
                </>
              )}
            </button>
          </form>

          <div className="mt-8 text-center text-outline">
            <p className="text-label-sm">&copy; 2026 Bank Sampah Bala Aga Asri</p>
            <p className="text-[10px] opacity-70 mt-0.5">Sistem Informasi Bank Sampah v1.0</p>
          </div>
        </div>
      </main>

      <div className="mt-6 w-full max-w-md">
        <p className="text-label-sm text-on-surface-variant text-center mb-3">
          Akun Demo (Klik untuk mengisi)
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {demoAccounts.map((acc) => (
            <button
              key={acc.email}
              onClick={() => { setEmail(acc.email); setPassword(acc.password); }}
              className="text-left p-3 rounded-xl bg-surface border border-outline-variant hover:border-primary-container/40 hover:bg-primary-light/30 transition-all text-label-sm"
            >
              <p className="font-semibold text-on-surface">{acc.label}</p>
              <p className="text-[10px] text-on-surface-variant mt-0.5 truncate" title={acc.email}>{acc.email}</p>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
