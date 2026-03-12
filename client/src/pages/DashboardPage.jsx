import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Link } from 'react-router-dom';
import axios from 'axios';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from 'recharts';

const ADMIN_ROLES = ['ADMIN', 'SUPER_ADMIN', 'OWNER'];

export default function DashboardPage() {
  const { user, logout } = useAuth();

  const initial = user?.name?.charAt(0)?.toUpperCase() || '?';
  const canEditPrice = user?.role === 'ADMIN';

  // --- Price State ---
  const [currentHarga, setCurrentHarga] = useState(null);
  const [priceHistory, setPriceHistory] = useState([]);
  const [newHarga, setNewHarga] = useState('');
  const [priceLoading, setPriceLoading] = useState(true);
  const [priceError, setPriceError] = useState('');
  const [priceSuccess, setPriceSuccess] = useState('');
  const [priceSubmitting, setPriceSubmitting] = useState(false);

  const fetchPriceData = async () => {
    setPriceLoading(true);
    setPriceError('');
    try {
      const [resLatest, resHistory] = await Promise.all([
        axios.get('/api/harga/latest').catch(() => null),
        axios.get('/api/harga/history'),
      ]);

      if (resLatest) setCurrentHarga(resLatest.data);

      const chartData = resHistory.data.map(item => {
        const d = new Date(item.diperbarui);
        return {
          hargaNum: parseFloat(item.harga),
          label: d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short' })
        };
      });
      setPriceHistory(chartData);
    } catch (err) {
      if (err.response?.status !== 404) {
        setPriceError('Gagal memuat data harga.');
      }
    } finally {
      setPriceLoading(false);
    }
  };

  useEffect(() => {
    fetchPriceData();
    if (user?.role === 'PENGUMPUL') {
      fetchPenugasan();
    }
  }, [user]);

  // --- Penugasan State (For Pengumpul) ---
  const [penugasanData, setPenugasanData] = useState(null);
  const [penugasanLoading, setPenugasanLoading] = useState(false);
  const [absenLoading, setAbsenLoading] = useState(false);
  const [absenMessage, setAbsenMessage] = useState('');
  // Force re-render every minute to update button status automatically
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 60000);
    return () => clearInterval(timer);
  }, []);

  const fetchPenugasan = async () => {
    setPenugasanLoading(true);
    try {
      const token = localStorage.getItem('ecola_token');
      const res = await axios.get('/api/penugasan/my', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.data.assigned) {
        setPenugasanData(res.data.data);
      } else {
        setPenugasanData(null);
      }
    } catch (err) {
      console.error('Failed to fetch penugasan', err);
    } finally {
      setPenugasanLoading(false);
    }
  };

  const handleAbsen = async () => {
    if (!penugasanData) return;
    setAbsenLoading(true);
    setAbsenMessage('');
    try {
      const token = localStorage.getItem('ecola_token');
      const res = await axios.post('/api/penugasan/absen', 
        { penugasan_id: penugasanData.id },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setAbsenMessage(`✅ ${res.data.message} (${res.data.status})`);
      fetchPenugasan(); // Refresh data
    } catch (err) {
      setAbsenMessage(`❌ ${err.response?.data?.error || 'Gagal absen'}`);
    } finally {
      setAbsenLoading(false);
    }
  };

  const getAbsenButtonState = (shift) => {
    const hour = currentTime.getHours();
    
    // Status if already clicked is handled in UI directly
    
    if (shift === '1') {
      if (hour < 8) return { disabled: true, text: 'Belum Waktunya', bgColor: '#374151', color: '#9ca3af' };
      if (hour >= 8 && hour < 13) return { disabled: false, text: 'Hadir Sekarang', bgColor: '#10b981', color: 'white' };
      return { disabled: true, text: 'Waktu Habis', bgColor: '#374151', color: '#9ca3af' };
    } else if (shift === '2') {
      if (hour < 13) return { disabled: true, text: 'Belum Waktunya', bgColor: '#374151', color: '#9ca3af' };
      if (hour >= 13 && hour < 17) return { disabled: false, text: 'Hadir Sekarang', bgColor: '#10b981', color: 'white' };
      return { disabled: true, text: 'Waktu Habis', bgColor: '#374151', color: '#9ca3af' };
    }
    return { disabled: true, text: 'Error', bgColor: '#374151', color: '#9ca3af' };
  };

  const handleUpdateHarga = async (e) => {
    e.preventDefault();
    if (!newHarga || isNaN(newHarga) || Number(newHarga) <= 0) {
      setPriceError('Masukkan angka harga yang valid.');
      return;
    }
    setPriceSubmitting(true);
    setPriceError('');
    setPriceSuccess('');
    try {
      const token = localStorage.getItem('ecola_token');
      await axios.post('/api/harga', { harga: parseFloat(newHarga) }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setPriceSuccess('✅ Harga berhasil diperbarui!');
      setNewHarga('');
      fetchPriceData();
    } catch (err) {
      setPriceError(err.response?.data?.error || 'Gagal memperbarui harga.');
    } finally {
      setPriceSubmitting(false);
    }
  };

  return (
    <div className="dashboard-layout">
      {/* Navigation Bar */}
      <nav className="dashboard-nav">
        <div className="brand-header">
          <div className="brand-icon">E</div>
          <span className="brand-name">Ecola</span>
        </div>

        <div className="nav-user">
          <div className="user-info">
            <div className="user-name">{user?.name}</div>
            <div className="user-role">{user?.role}</div>
          </div>
          <div className="avatar">{initial}</div>
          <button className="btn-logout" onClick={logout}>
            Logout
          </button>
        </div>
      </nav>

      {/* Dashboard Content */}
      <div className="dashboard-content">
        <div className="welcome-section">
          <h1>Selamat Datang, {user?.name}! 👋</h1>
          <p>Dashboard Anda sudah siap.</p>

          {user?.role === 'SUPER_ADMIN' && (
            <div style={{ marginTop: '1rem', marginBottom: '2rem', display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
              <Link to="/screening" className="btn btn-primary" style={{ backgroundColor: '#f59e0b', borderColor: '#d97706', textDecoration: 'none', display: 'inline-block' }}>
                🔍 Screening Pengumpul & Admin
              </Link>
              <a href="http://localhost:5174" target="_blank" rel="noopener noreferrer" className="btn btn-outline" style={{ textDecoration: 'none', display: 'inline-block', padding: '0.75rem 1.5rem', borderRadius: '0.375rem', fontWeight: '500' }}>
                ➕ Registrasi Internal (Tab Baru)
              </a>
              <Link to="/lokasi" className="btn btn-primary" style={{ backgroundColor: '#3b82f6', borderColor: '#2563eb', textDecoration: 'none', display: 'inline-block' }}>
                📍 Manajemen Lokasi
              </Link>
              <Link to="/penugasan" className="btn btn-primary" style={{ backgroundColor: '#10b981', borderColor: '#059669', textDecoration: 'none', display: 'inline-block' }}>
                📋 Penugasan Pengumpul
              </Link>
            </div>
          )}

          {user?.role === 'ADMIN' && (
            <div style={{ marginTop: '1rem', marginBottom: '2rem', display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
              <Link to="/lokasi" className="btn btn-primary" style={{ backgroundColor: '#3b82f6', borderColor: '#2563eb', textDecoration: 'none', display: 'inline-block' }}>
                📍 Manajemen Lokasi
              </Link>
              <Link to="/penugasan" className="btn btn-primary" style={{ backgroundColor: '#10b981', borderColor: '#059669', textDecoration: 'none', display: 'inline-block' }}>
                📋 Penugasan Pengumpul
              </Link>
            </div>
          )}

          {/* Placeholder Stats */}
          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-icon">🛢️</div>
              <div className="stat-value">0 L</div>
              <div className="stat-label">Total Minyak Terjual</div>
            </div>
            <div className="stat-card">
              <div className="stat-icon">📦</div>
              <div className="stat-value">0</div>
              <div className="stat-label">Transaksi</div>
            </div>
            <div className="stat-card">
              <div className="stat-icon">💰</div>
              <div className="stat-value">Rp 0</div>
              <div className="stat-label">Pendapatan</div>
            </div>
            <div className="stat-card">
              <div className="stat-icon">📍</div>
              <div className="stat-value">-</div>
              <div className="stat-label">Pengumpul Terdekat</div>
            </div>
          </div>
        </div>

        {/* ===== Penugasan Section (Only for PENGUMPUL) ===== */}
        {user?.role === 'PENGUMPUL' && (
          <div style={{ marginTop: '2rem' }}>
            <h2 style={{ margin: '0 0 1.25rem', fontSize: '1.25rem', fontWeight: '600', color: '#f0f4ff' }}>
              📋 Jadwal Penugasan Hari Ini
            </h2>
            
            {penugasanLoading ? (
               <div style={{ color: '#9ca3af' }}>Memuat jadwal...</div>
            ) : penugasanData ? (
               <div style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '1rem', padding: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
                 <div>
                   <div style={{ fontSize: '1.125rem', fontWeight: 'bold', color: '#f9fafb', marginBottom: '0.25rem' }}>
                     Lokasi: {penugasanData.alamat}
                   </div>
                   <div style={{ color: '#9ca3af', fontSize: '0.95rem', marginBottom: '0.5rem' }}>
                     📍 Koordinat: {penugasanData.koordinat}
                   </div>
                   <div style={{ display: 'inline-block', backgroundColor: 'rgba(59, 130, 246, 0.2)', color: '#60a5fa', padding: '0.25rem 0.75rem', borderRadius: '9999px', fontSize: '0.875rem', fontWeight: '600' }}>
                     Shift {penugasanData.shift} ({penugasanData.shift === '1' ? '08:00 - 13:00' : '13:00 - 17:00'})
                   </div>
                   <div style={{ marginTop: '0.5rem', fontSize: '0.85rem', color: '#d1d5db' }}>
                     Status Kehadiran: <strong style={{ color: (penugasanData.status_kehadiran || 'Belum Absen') === 'Hadir' ? '#34d399' : (penugasanData.status_kehadiran || 'Belum Absen') === 'Telat' ? '#fbbf24' : '#9ca3af' }}>{penugasanData.status_kehadiran || 'Belum Absen'}</strong>
                   </div>
                 </div>
                 
                 <div>
                   {(penugasanData.status_kehadiran || 'Belum Absen') === 'Belum Absen' ? (
                     <button
                       onClick={handleAbsen}
                       disabled={absenLoading || getAbsenButtonState(penugasanData.shift).disabled}
                       style={{
                         padding: '0.75rem 1.5rem',
                         backgroundColor: getAbsenButtonState(penugasanData.shift).bgColor,
                         color: getAbsenButtonState(penugasanData.shift).color,
                         fontWeight: 'bold',
                         border: 'none',
                         borderRadius: '0.5rem',
                         cursor: getAbsenButtonState(penugasanData.shift).disabled ? 'not-allowed' : 'pointer',
                         transition: 'all 0.2s',
                         fontSize: '1rem',
                         boxShadow: getAbsenButtonState(penugasanData.shift).disabled ? 'none' : '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
                       }}
                     >
                       {absenLoading ? 'Memproses...' : getAbsenButtonState(penugasanData.shift).text}
                     </button>
                   ) : (
                     <button
                       disabled
                       style={{
                         padding: '0.75rem 1.5rem',
                         backgroundColor: '#374151',
                         color: '#9ca3af',
                         fontWeight: 'bold',
                         border: 'none',
                         borderRadius: '0.5rem',
                         cursor: 'not-allowed',
                         fontSize: '1rem'
                       }}
                     >
                       Tercatat ({penugasanData.status_kehadiran})
                     </button>
                   )}
                   {absenMessage && <div style={{ marginTop: '0.5rem', fontSize: '0.85rem', color: '#fbbf24' }}>{absenMessage}</div>}
                 </div>
               </div>
            ) : (
               <div style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '1rem', padding: '1.5rem', textAlign: 'center', color: '#9ca3af' }}>
                 Belum ada lokasi penugasan untuk Anda hari ini. <br/>(Status: Kosong)
               </div>
            )}
          </div>
        )}

        {/* ===== Price Management Section (Visible to all, editable by Admin) ===== */}
        <div style={{ marginTop: '2rem' }}>
          <h2 style={{ margin: '0 0 1.25rem', fontSize: '1.25rem', fontWeight: '600', color: '#f0f4ff' }}>
              💰 Manajemen Harga Minyak
            </h2>

            {priceError && (
              <div style={{ background: '#7f1d1d', color: '#fca5a5', padding: '0.75rem 1rem', borderRadius: '0.5rem', marginBottom: '1rem', fontSize: '0.875rem' }}>
                ⚠️ {priceError}
              </div>
            )}
            {priceSuccess && (
              <div style={{ background: '#14532d', color: '#86efac', padding: '0.75rem 1rem', borderRadius: '0.5rem', marginBottom: '1rem', fontSize: '0.875rem' }}>
                {priceSuccess}
              </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) minmax(0,2fr)', gap: '1.5rem', alignItems: 'start' }}>

              {/* Current Price + Update Form */}
              <div style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '1rem', padding: '1.5rem' }}>
                <div style={{ fontSize: '0.8125rem', color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.5rem' }}>
                  Harga Saat Ini
                </div>
                {priceLoading ? (
                  <div style={{ color: '#6b7280', fontSize: '1rem' }}>Memuat…</div>
                ) : (
                  <div style={{ fontSize: '2rem', fontWeight: '700', color: '#34d399', letterSpacing: '-0.025em' }}>
                    {currentHarga
                      ? `Rp ${parseFloat(currentHarga.harga).toLocaleString('id-ID')}`
                      : 'Belum diatur'}
                  </div>
                )}
                {currentHarga && (
                  <div style={{ fontSize: '0.75rem', color: '#6b7280', marginTop: '0.4rem' }}>
                    Diperbarui: {new Date(currentHarga.diperbarui).toLocaleString('id-ID')}
                  </div>
                )}

                {canEditPrice && (
                  <>
                    <hr style={{ border: 'none', borderTop: '1px solid rgba(255,255,255,0.1)', margin: '1.25rem 0' }} />

                    <form onSubmit={handleUpdateHarga} style={{ display: 'flex', flexDirection: 'column', gap: '0.875rem' }}>
                      <label style={{ fontSize: '0.875rem', color: '#d1d5db' }}>
                        Harga Baru (Rp/Liter)
                      </label>
                      <input
                        type="number"
                        min="1"
                        placeholder="Contoh: 10500"
                        value={newHarga}
                        onChange={e => setNewHarga(e.target.value)}
                        required
                        style={{
                          padding: '0.625rem 0.875rem',
                          borderRadius: '0.5rem',
                          border: '1px solid rgba(255,255,255,0.15)',
                          background: 'rgba(0,0,0,0.3)',
                          color: '#f9fafb',
                          fontSize: '0.9375rem',
                          outline: 'none',
                          width: '100%',
                          boxSizing: 'border-box'
                        }}
                      />
                      <button
                        type="submit"
                        disabled={priceSubmitting}
                        style={{
                          padding: '0.625rem',
                          background: priceSubmitting ? '#374151' : '#059669',
                          color: 'white',
                          fontWeight: '600',
                          border: 'none',
                          borderRadius: '0.5rem',
                          cursor: priceSubmitting ? 'not-allowed' : 'pointer',
                          transition: 'background 0.2s',
                          fontSize: '0.9375rem'
                        }}
                      >
                        {priceSubmitting ? 'Menyimpan…' : 'Simpan Harga Baru'}
                      </button>
                    </form>
                  </>
                )}
              </div>

              {/* Price History Chart */}
              <div style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '1rem', padding: '1.5rem' }}>
                <div style={{ fontSize: '0.8125rem', color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '1rem' }}>
                  📈 Riwayat Fluktuasi Harga
                </div>

                {priceLoading ? (
                  <div style={{ height: '240px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#6b7280' }}>Memuat grafik…</div>
                ) : priceHistory.length < 2 ? (
                  <div style={{ height: '240px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#6b7280', fontSize: '0.875rem', textAlign: 'center' }}>
                    Grafik muncul setelah<br />ada ≥ 2 riwayat perubahan harga.
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height={240}>
                    <LineChart data={priceHistory} margin={{ top: 5, right: 10, bottom: 5, left: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" vertical={false} />
                      <XAxis dataKey="label" stroke="#6b7280" fontSize={11} tickMargin={8} />
                      <YAxis
                        stroke="#6b7280"
                        fontSize={11}
                        width={75}
                        tickFormatter={v => `Rp ${(v / 1000).toFixed(1)}k`}
                      />
                      <Tooltip
                        contentStyle={{ background: '#1f2937', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '0.5rem', color: '#f9fafb' }}
                        formatter={v => [`Rp ${v.toLocaleString('id-ID')}`, 'Harga']}
                        labelStyle={{ color: '#9ca3af' }}
                      />
                      <Line
                        type="monotone"
                        dataKey="hargaNum"
                        stroke="#34d399"
                        strokeWidth={2.5}
                        dot={{ fill: '#34d399', r: 4, strokeWidth: 0 }}
                        activeDot={{ r: 6 }}
                        animationDuration={1200}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>
          </div>
      </div>
    </div>
  );
}
