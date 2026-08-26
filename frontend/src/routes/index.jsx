import { lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from '../context/AuthContext.jsx';
import ProtectedRoute from './ProtectedRoute.jsx';
import DashboardLayout from '../components/layout/DashboardLayout.jsx';
import Login from '../pages/auth/Login.jsx';

const DashboardSuperAdmin = lazy(() => import('../pages/dashboard/DashboardSuperAdmin.jsx'));
const DashboardPetugas = lazy(() => import('../pages/dashboard/DashboardPetugas.jsx'));
const DashboardOperator = lazy(() => import('../pages/dashboard/DashboardOperator.jsx'));
const DaftarNasabah = lazy(() => import('../pages/nasabah/DaftarNasabah.jsx'));
const DetailNasabah = lazy(() => import('../pages/nasabah/DetailNasabah.jsx'));
const TransaksiBeli = lazy(() => import('../pages/transaksi-beli/TransaksiBeli.jsx'));
const TransaksiJual = lazy(() => import('../pages/transaksi-jual/TransaksiJual.jsx'));
const AjukanPenarikan = lazy(() => import('../pages/penarikan/AjukanPenarikan.jsx'));
const StatusPengajuan = lazy(() => import('../pages/penarikan/StatusPengajuan.jsx'));
const AntrianApproval = lazy(() => import('../pages/penarikan/AntrianApproval.jsx'));
const Laporan = lazy(() => import('../pages/laporan/Laporan.jsx'));
const PerbandinganUnit = lazy(() => import('../pages/laporan/PerbandinganUnit.jsx'));
const MasterUnit = lazy(() => import('../pages/master-data/unit/MasterUnit.jsx'));
const MasterPengguna = lazy(() => import('../pages/master-data/pengguna/MasterPengguna.jsx'));
const MasterKategoriJenis = lazy(() => import('../pages/master-data/kategori-jenis/MasterKategoriJenis.jsx'));
const MasterHarga = lazy(() => import('../pages/master-data/harga/MasterHarga.jsx'));
const MasterPengepul = lazy(() => import('../pages/master-data/pengepul/MasterPengepul.jsx'));
const Pengaturan = lazy(() => import('../pages/master-data/pengaturan/Pengaturan.jsx'));

export default function AppRouter() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<Login />} />

          <Route
            path="/dashboard"
            element={
              <DashboardLayout title="Dashboard">
                <DashboardDispatcher />
              </DashboardLayout>
            }
          />

          <Route
            path="/nasabah"
            element={
              <DashboardLayout title="Daftar Nasabah">
                <ProtectedRoute><DaftarNasabah /></ProtectedRoute>
              </DashboardLayout>
            }
          />
          <Route
            path="/nasabah/:id"
            element={
              <DashboardLayout title="Detail Nasabah">
                <ProtectedRoute><DetailNasabah /></ProtectedRoute>
              </DashboardLayout>
            }
          />

          <Route
            path="/transaksi-beli"
            element={
              <DashboardLayout title="Transaksi Beli Sampah">
                <ProtectedRoute roles={['super_admin', 'petugas']}><TransaksiBeli /></ProtectedRoute>
              </DashboardLayout>
            }
          />

          <Route
            path="/transaksi-jual"
            element={
              <DashboardLayout title="Transaksi Jual Sampah">
                <ProtectedRoute roles={['super_admin', 'operator']}><TransaksiJual /></ProtectedRoute>
              </DashboardLayout>
            }
          />

          <Route
            path="/penarikan"
            element={
              <DashboardLayout title="Ajukan Penarikan Saldo">
                <ProtectedRoute roles={['super_admin', 'petugas']}><AjukanPenarikan /></ProtectedRoute>
              </DashboardLayout>
            }
          />
          <Route
            path="/penarikan/status"
            element={
              <DashboardLayout title="Status Pengajuan">
                <ProtectedRoute roles={['super_admin', 'petugas']}><StatusPengajuan /></ProtectedRoute>
              </DashboardLayout>
            }
          />
          <Route
            path="/penarikan/approval"
            element={
              <DashboardLayout title="Antrian Approval Penarikan Saldo" showUnitSelector>
                <ProtectedRoute roles={['super_admin', 'operator']}><AntrianApproval /></ProtectedRoute>
              </DashboardLayout>
            }
          />

          <Route
            path="/laporan"
            element={
              <DashboardLayout title="Laporan" showUnitSelector>
                <ProtectedRoute roles={['super_admin', 'operator', 'petugas']}><Laporan /></ProtectedRoute>
              </DashboardLayout>
            }
          />
          <Route
            path="/laporan/perbandingan"
            element={
              <DashboardLayout title="Perbandingan Unit">
                <ProtectedRoute roles={['super_admin', 'operator']}><PerbandinganUnit /></ProtectedRoute>
              </DashboardLayout>
            }
          />

          <Route
            path="/master-data/unit"
            element={
              <DashboardLayout title="Manajemen Unit">
                <ProtectedRoute roles={['super_admin']}><MasterUnit /></ProtectedRoute>
              </DashboardLayout>
            }
          />
          <Route
            path="/master-data/pengguna"
            element={
              <DashboardLayout title="Manajemen Pengguna">
                <ProtectedRoute roles={['super_admin']}><MasterPengguna /></ProtectedRoute>
              </DashboardLayout>
            }
          />
          <Route
            path="/master-data/kategori-jenis"
            element={
              <DashboardLayout title="Kategori & Jenis Sampah">
                <ProtectedRoute roles={['super_admin']}><MasterKategoriJenis /></ProtectedRoute>
              </DashboardLayout>
            }
          />
          <Route
            path="/master-data/harga"
            element={
              <DashboardLayout title="Manajemen Harga">
                <ProtectedRoute roles={['super_admin']}><MasterHarga /></ProtectedRoute>
              </DashboardLayout>
            }
          />
          <Route
            path="/master-data/pengepul"
            element={
              <DashboardLayout title="Manajemen Pengepul">
                <ProtectedRoute roles={['super_admin', 'operator']}><MasterPengepul /></ProtectedRoute>
              </DashboardLayout>
            }
          />
          <Route
            path="/pengaturan"
            element={
              <DashboardLayout title="Pengaturan">
                <ProtectedRoute roles={['super_admin']}><Pengaturan /></ProtectedRoute>
              </DashboardLayout>
            }
          />

          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

function DashboardDispatcher() {
  const { isSuperAdmin, isPetugas, isOperator } = useAuth();

  if (isSuperAdmin) return <DashboardSuperAdmin />;
  if (isPetugas) return <DashboardPetugas />;
  if (isOperator) return <DashboardOperator />;
  return <Navigate to="/login" />;
}
