import { Routes, Route, Navigate } from 'react-router-dom';
import RegisterPengumpulPage from './pages/RegisterPengumpulPage';
import DashboardPage from './pages/DashboardPage';
import LokasiPage from './pages/LokasiPage';
import PenugasanPage from './pages/PenugasanPage';

export default function App() {
  return (
    <Routes>
      <Route path="/admin/dashboard" element={<DashboardPage />} />
      <Route path="/admin/register-pengumpul" element={<RegisterPengumpulPage />} />
      <Route path="/admin/lokasi" element={<LokasiPage />} />
      <Route path="/admin/penugasan" element={<PenugasanPage />} />
      <Route path="*" element={<Navigate to="/admin/dashboard" />} />
    </Routes>
  );
}
