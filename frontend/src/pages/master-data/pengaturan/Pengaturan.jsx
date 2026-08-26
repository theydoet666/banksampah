import { useState, useRef, useEffect, useCallback } from 'react';
import { useToastContext } from '../../../components/layout/DashboardLayout.jsx';
import { supabase } from '../../../services/supabaseClient.js';

const DEFAULT_SETTINGS = {
  nama_sistem: 'Bala Aga Asri',
  tagline: 'Bank Sampah Desa Belega',
  nama_desa: 'Desa Belega',
  kecamatan: 'Blahbatuh',
  kabupaten: 'Gianyar',
  alamat_lengkap: 'Jl. Raya Belega, Kec. Blahbatuh',
  kontak: '0812-3456-7890',
  logo_url: '',
};

function resizeLogo(file, maxSize) {
  return new Promise((resolve) => {
    if (!file.type.startsWith('image/')) {
      resolve(null);
      return;
    }
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const ratio = Math.min(maxSize / img.width, maxSize / img.height, 1);
        if (ratio >= 1) {
          resolve(e.target.result);
          return;
        }
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * ratio);
        canvas.height = Math.round(img.height * ratio);
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/png'));
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  });
}

export default function Pengaturan() {
  const { showToast } = useToastContext();
  const fileInputRef = useRef(null);

  const [settings, setSettings] = useState({ ...DEFAULT_SETTINGS });
  const [logoPreview, setLogoPreview] = useState(null);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const fetchSettings = useCallback(async () => {
    try {
      const { data } = await supabase.from('system_settings').select('*').limit(1).single();
      if (data) {
        const remote = { ...DEFAULT_SETTINGS, ...data };
        setSettings(remote);
        if (remote.logo_url) setLogoPreview(remote.logo_url);
      }
    } catch (err) {
      if (err.code !== 'PGRST116') {
        showToast('Gagal memuat pengaturan: ' + err.message, 'error');
      }
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    fetchSettings();
  }, [fetchSettings]);

  function handleFieldChange(key, value) {
    setSettings((prev) => ({ ...prev, [key]: value }));
  }

  async function handleLogoUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const base64 = await resizeLogo(file, 200);
      if (!base64) {
        showToast('Format gambar tidak didukung.', 'error');
        return;
      }
      setLogoPreview(base64);
      setSettings((prev) => ({ ...prev, logo_url: base64 }));
    } catch {
      showToast('Gagal membaca file gambar.', 'error');
    }
  }

  function handleRemoveLogo() {
    setLogoPreview(null);
    setSettings((prev) => ({ ...prev, logo_url: '' }));
    if (fileInputRef.current) fileInputRef.current.value = '';
  }

  async function handleSave() {
    setShowConfirm(false);
    setSaving(true);
    try {
      const { error } = await supabase.from('system_settings').upsert({ id: 1, ...settings });
      if (error) throw error;

      if (settings.logo_url) {
        let link = document.querySelector("link[rel~='icon']");
        if (!link) {
          link = document.createElement('link');
          link.rel = 'icon';
          document.head.appendChild(link);
        }
        link.href = settings.logo_url;
      }

      showToast('Pengaturan sistem berhasil disimpan! Perubahan langsung diterapkan.', 'success');
    } catch (err) {
      showToast('Gagal menyimpan: ' + err.message, 'error');
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin w-8 h-8 border-2 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h2 className="font-headline text-headline-lg text-on-surface">Pengaturan Sistem</h2>
        <p className="font-body-md text-body-md text-on-surface-variant mt-1">
          Konfigurasi identitas sistem dan informasi desa. Hanya dapat diakses oleh Super Admin.
        </p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 space-y-6">
          {/* Identitas Sistem */}
          <div className="bg-surface-container-lowest rounded-xl border border-outline-variant overflow-hidden">
            <div className="p-6 border-b border-outline-variant">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-primary-light flex items-center justify-center text-primary">
                  <span className="material-symbols-outlined text-[20px]">badge</span>
                </div>
                <div>
                  <h3 className="font-headline text-headline-md text-on-surface">Identitas Sistem</h3>
                  <p className="text-label-sm text-on-surface-variant">Nama sistem, tagline, dan logo</p>
                </div>
              </div>
            </div>
            <div className="p-6 space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label className="block font-label-sm text-label-sm text-on-surface-variant mb-1.5">
                    Nama Sistem
                  </label>
                  <input
                    type="text"
                    value={settings.nama_sistem}
                    onChange={(e) => handleFieldChange('nama_sistem', e.target.value)}
                    className="w-full px-4 py-3 bg-background border border-outline-variant rounded-xl font-body-md text-body-md text-on-surface focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-shadow"
                  />
                </div>
                <div>
                  <label className="block font-label-sm text-label-sm text-on-surface-variant mb-1.5">
                    Tagline
                  </label>
                  <input
                    type="text"
                    value={settings.tagline}
                    onChange={(e) => handleFieldChange('tagline', e.target.value)}
                    className="w-full px-4 py-3 bg-background border border-outline-variant rounded-xl font-body-md text-body-md text-on-surface focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-shadow"
                  />
                </div>
              </div>

              <div>
                <label className="block font-label-sm text-label-sm text-on-surface-variant mb-1.5">
                  Logo Sistem
                </label>
                <div className="flex items-start gap-5">
                  <div className="w-24 h-24 rounded-full bg-primary-light border-2 border-dashed border-outline-variant flex items-center justify-center overflow-hidden flex-shrink-0">
                    {logoPreview || settings.logo_url ? (
                      <img
                        src={logoPreview || settings.logo_url}
                        alt="Logo"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="material-symbols-outlined text-[44px] text-primary-container">recycling</span>
                    )}
                  </div>
                  <div className="space-y-2 flex-1">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleLogoUpload}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-2 px-4 py-2.5 bg-primary-light text-primary rounded-xl font-label-sm text-label-sm hover:bg-primary-light/70 transition-colors"
                    >
                      <span className="material-symbols-outlined text-[16px]">upload</span>
                      Upload Logo
                    </button>
                    {(logoPreview || settings.logo_url) && (
                      <button
                        type="button"
                        onClick={handleRemoveLogo}
                        className="block text-label-sm text-danger hover:underline"
                      >
                        Hapus logo
                      </button>
                    )}
                    <p className="text-label-sm text-on-surface-variant">
                      Format PNG/JPG, maksimal 2MB. Logo otomatis diresize ke maksimal 200px.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Informasi Desa */}
          <div className="bg-surface-container-lowest rounded-xl border border-outline-variant overflow-hidden">
            <div className="p-6 border-b border-outline-variant">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-orange-50 flex items-center justify-center text-secondary">
                  <span className="material-symbols-outlined text-[20px]">location_city</span>
                </div>
                <div>
                  <h3 className="font-headline text-headline-md text-on-surface">Informasi Desa</h3>
                  <p className="text-label-sm text-on-surface-variant">Data desa untuk footer dan kop laporan</p>
                </div>
              </div>
            </div>
            <div className="p-6 space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label className="block font-label-sm text-label-sm text-on-surface-variant mb-1.5">Nama Desa</label>
                  <input type="text" value={settings.nama_desa} onChange={(e) => handleFieldChange('nama_desa', e.target.value)} className="w-full px-4 py-3 bg-background border border-outline-variant rounded-xl font-body-md text-body-md text-on-surface focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-shadow" />
                </div>
                <div>
                  <label className="block font-label-sm text-label-sm text-on-surface-variant mb-1.5">Kecamatan</label>
                  <input type="text" value={settings.kecamatan} onChange={(e) => handleFieldChange('kecamatan', e.target.value)} className="w-full px-4 py-3 bg-background border border-outline-variant rounded-xl font-body-md text-body-md text-on-surface focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-shadow" />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label className="block font-label-sm text-label-sm text-on-surface-variant mb-1.5">Kabupaten</label>
                  <input type="text" value={settings.kabupaten} onChange={(e) => handleFieldChange('kabupaten', e.target.value)} className="w-full px-4 py-3 bg-background border border-outline-variant rounded-xl font-body-md text-body-md text-on-surface focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-shadow" />
                </div>
                <div>
                  <label className="block font-label-sm text-label-sm text-on-surface-variant mb-1.5">Kontak / No. Telepon</label>
                  <input type="text" value={settings.kontak} onChange={(e) => handleFieldChange('kontak', e.target.value)} className="w-full px-4 py-3 bg-background border border-outline-variant rounded-xl font-body-md text-body-md text-on-surface focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-shadow" />
                </div>
              </div>
              <div>
                <label className="block font-label-sm text-label-sm text-on-surface-variant mb-1.5">Alamat Lengkap</label>
                <textarea
                  rows={3}
                  value={settings.alamat_lengkap}
                  onChange={(e) => handleFieldChange('alamat_lengkap', e.target.value)}
                  className="w-full px-4 py-3 bg-background border border-outline-variant rounded-xl font-body-md text-body-md text-on-surface focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-shadow resize-none"
                />
              </div>
            </div>
          </div>

          {/* Tombol Simpan */}
          <div className="flex justify-end">
            <button
              onClick={() => setShowConfirm(true)}
              disabled={saving}
              className="inline-flex items-center gap-2 px-6 py-3 bg-primary-container text-on-primary rounded-xl font-label-sm text-label-sm hover:bg-primary transition-colors shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {saving ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Menyimpan...
                </>
              ) : (
                <>
                  <span className="material-symbols-outlined text-[18px]">save</span>
                  Simpan Perubahan
                </>
              )}
            </button>
          </div>
        </div>

        {/* Sidebar Preview */}
        <div className="space-y-6">
          <div className="bg-surface-container-lowest rounded-xl border border-outline-variant overflow-hidden sticky top-24">
            <div className="p-5 border-b border-outline-variant">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-on-surface-variant text-[18px]">visibility</span>
                <h4 className="font-label-sm text-label-sm text-on-surface-variant">Pratinjau</h4>
              </div>
            </div>
            <div className="p-6 space-y-5">
              <div className="text-center">
                <div className="w-20 h-20 mx-auto mb-3 rounded-full bg-primary-light border border-outline-variant/40 flex items-center justify-center overflow-hidden">
                  {logoPreview || settings.logo_url ? (
                    <img src={logoPreview || settings.logo_url} alt="Preview" className="w-full h-full object-cover" />
                  ) : (
                    <span className="material-symbols-outlined text-[36px] text-primary-container">recycling</span>
                  )}
                </div>
                <p className="font-headline text-headline-md font-bold text-primary-container">
                  {settings.nama_sistem || 'Nama Sistem'}
                </p>
                <p className="text-label-sm text-on-surface-variant mt-0.5">
                  {settings.tagline || 'Tagline'}
                </p>
              </div>

              <div className="p-4 bg-surface-container-low rounded-xl border border-outline-variant space-y-2">
                <p className="text-label-sm text-on-surface-variant uppercase tracking-wide">Info Desa</p>
                <div className="text-body-md">
                  <p className="text-on-surface font-semibold">{settings.nama_desa || '-'}</p>
                  <p className="text-on-surface-variant text-sm">
                    {[settings.kecamatan, settings.kabupaten].filter(Boolean).join(', ') || '-'}
                  </p>
                  <p className="text-on-surface-variant text-sm mt-1">{settings.alamat_lengkap || '-'}</p>
                  <p className="text-on-surface-variant text-sm">{settings.kontak || '-'}</p>
                </div>
              </div>

              <p className="text-label-sm text-on-surface-variant text-center">
                Ini adalah pratinjau bagaimana data akan tampil di sistem.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Konfirmasi Modal */}
      {showConfirm && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/30" onClick={() => setShowConfirm(false)} />
          <div className="relative bg-surface rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="p-6">
              <div className="w-12 h-12 rounded-full bg-primary-light flex items-center justify-center mb-4 mx-auto">
                <span className="material-symbols-outlined text-primary text-[28px]">save</span>
              </div>
              <h3 className="font-headline text-headline-md text-on-surface text-center mb-2">Simpan Perubahan?</h3>
              <p className="text-body-md text-on-surface-variant text-center mb-6">
                Perubahan konfigurasi sistem akan langsung diterapkan dan tercatat di log audit.
              </p>

              <div className="p-4 bg-surface-bright rounded-xl border border-outline-variant space-y-2 mb-6">
                <div className="flex justify-between text-label-sm">
                  <span className="text-on-surface-variant">Nama Sistem</span>
                  <span className="text-on-surface font-semibold">{settings.nama_sistem}</span>
                </div>
                <div className="flex justify-between text-label-sm">
                  <span className="text-on-surface-variant">Tagline</span>
                  <span className="text-on-surface">{settings.tagline}</span>
                </div>
              </div>

              <div className="flex gap-3 justify-end">
                <button
                  onClick={() => setShowConfirm(false)}
                  className="px-4 py-2.5 border border-outline-variant rounded-xl text-on-surface-variant hover:bg-surface-container-low transition-colors text-label-sm font-label-sm"
                >
                  Batal
                </button>
                <button
                  onClick={handleSave}
                  disabled={saving}
                  className="px-4 py-2.5 bg-primary-container text-on-primary rounded-xl hover:bg-primary transition-colors text-label-sm font-label-sm flex items-center gap-2 shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {saving ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      Menyimpan...
                    </>
                  ) : (
                    <>
                      <span className="material-symbols-outlined text-[16px]">check</span>
                      Ya, Simpan
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
