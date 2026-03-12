import { useState, useEffect } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from 'recharts';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3000/api',
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('ecola_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default function DashboardPage() {
  const [currentHarga, setCurrentHarga] = useState(null);
  const [history, setHistory] = useState([]);
  const [newHarga, setNewHarga] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const fetchHargaData = async () => {
    setLoading(true);
    setError('');
    try {
      const resLatest = await api.get('/harga/latest');
      setCurrentHarga(resLatest.data);

      const resHistory = await api.get('/harga/history');
      
      const chartData = resHistory.data.map(item => {
        const date = new Date(item.diperbarui);
        return {
          ...item,
          hargaNum: parseFloat(item.harga),
          formattedDate: date.toLocaleDateString('id-ID', {
            day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit'
          })
        };
      });
      
      setHistory(chartData);
    } catch (err) {
      if (err.response?.status === 404) {
        setCurrentHarga(null);
        setHistory([]);
      } else {
        setError('Gagal memuat data harga.');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHargaData();
  }, []);

  const handleUpdateHarga = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    
    if (!newHarga || isNaN(newHarga) || Number(newHarga) <= 0) {
      setError('Masukkan angka harga yang valid.');
      return;
    }

    try {
      await api.post('/harga', { harga: parseFloat(newHarga) });
      setSuccess('Harga berhasil diperbarui!');
      setNewHarga('');
      fetchHargaData();
    } catch (err) {
      setError(err.response?.data?.error || 'Gagal memperbarui harga.');
    }
  };

  return (
    <div style={{ padding: '2rem', fontFamily: 'Inter, sans-serif', backgroundColor: '#f9fafb', minHeight: '100vh', color: '#111827' }}>
      <header style={{ marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '1.875rem', fontWeight: 'bold', margin: '0 0 0.5rem 0' }}>Dashboard Admin</h1>
        <p style={{ color: '#6b7280', margin: 0, marginBottom: '1rem' }}>Kelola sistem Ecola</p>
        
        <nav style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
          <Link to="/admin/dashboard" style={{ padding: '0.5rem 1rem', backgroundColor: '#3b82f6', color: 'white', borderRadius: '0.375rem', textDecoration: 'none', fontWeight: '500' }}>Dashboard Harga</Link>
          <Link to="/admin/lokasi" style={{ padding: '0.5rem 1rem', backgroundColor: '#e5e7eb', color: '#1f2937', borderRadius: '0.375rem', textDecoration: 'none', fontWeight: '500' }}>Manajemen Lokasi</Link>
          <Link to="/admin/penugasan" style={{ padding: '0.5rem 1rem', backgroundColor: '#e5e7eb', color: '#1f2937', borderRadius: '0.375rem', textDecoration: 'none', fontWeight: '500' }}>Penugasan Pengumpul</Link>
        </nav>
      </header>

      {error && <div style={{ backgroundColor: '#fee2e2', color: '#b91c1c', padding: '1rem', borderRadius: '0.5rem', marginBottom: '1.5rem' }}>⚠️ {error}</div>}
      {success && <div style={{ backgroundColor: '#dcfce3', color: '#166534', padding: '1rem', borderRadius: '0.5rem', marginBottom: '1.5rem' }}>✅ {success}</div>}

      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 2fr)', gap: '2rem', alignItems: 'start' }}>
        
        {/* Left Column: Current Price Edit */}
        <div style={{ backgroundColor: 'white', padding: '1.5rem', borderRadius: '1rem', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)' }}>
          <h2 style={{ fontSize: '1.25rem', fontWeight: '600', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            💰 Harga Minyak Saat Ini
          </h2>
          
          {loading ? (
             <div style={{ color: '#6b7280' }}>Memuat...</div>
          ) : (
            <div style={{ marginBottom: '2rem' }}>
               <div style={{ fontSize: '2.5rem', fontWeight: 'bold', color: '#059669' }}>
                 {currentHarga ? `Rp ${parseFloat(currentHarga.harga).toLocaleString('id-ID')}` : 'Belum diatur'}
               </div>
               {currentHarga && (
                 <div style={{ fontSize: '0.875rem', color: '#9ca3af', marginTop: '0.5rem' }}>
                   Terakhir diperbarui: {new Date(currentHarga.diperbarui).toLocaleString('id-ID')}
                 </div>
               )}
            </div>
          )}

          <hr style={{ border: 'none', borderTop: '1px solid #e5e7eb', margin: '1.5rem 0' }} />

          <h3 style={{ fontSize: '1.125rem', fontWeight: '500', marginBottom: '1rem' }}>Perbarui Harga</h3>
          <form onSubmit={handleUpdateHarga} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div>
              <label htmlFor="hargaBaru" style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', marginBottom: '0.5rem', color: '#374151' }}>Harga Baru (Rp/Liter)</label>
              <input
                id="hargaBaru"
                type="number"
                value={newHarga}
                onChange={(e) => setNewHarga(e.target.value)}
                placeholder="Misal: 10500"
                style={{ width: '100%', padding: '0.75rem', borderRadius: '0.5rem', border: '1px solid #d1d5db', outline: 'none', transition: 'border-color 0.2s' }}
                required
              />
            </div>
            <button 
              type="submit" 
              style={{ padding: '0.75rem', backgroundColor: '#059669', color: 'white', fontWeight: '600', border: 'none', borderRadius: '0.5rem', cursor: 'pointer', transition: 'background-color 0.2s' }}
              onMouseOver={(e) => e.target.style.backgroundColor = '#047857'}
              onMouseOut={(e) => e.target.style.backgroundColor = '#059669'}
            >
              Simpan Harga Baru
            </button>
          </form>
        </div>

        {/* Right Column: Chart */}
        <div style={{ backgroundColor: 'white', padding: '1.5rem', borderRadius: '1rem', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)' }}>
          <h2 style={{ fontSize: '1.25rem', fontWeight: '600', marginBottom: '1.5rem' }}>📈 Riwayat Fluktuasi Harga</h2>
          
          {loading ? (
            <div style={{ height: '300px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#6b7280' }}>Memuat grafik...</div>
          ) : history.length < 2 ? (
            <div style={{ height: '300px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#9ca3af', backgroundColor: '#f9fafb', borderRadius: '0.5rem' }}>
              Grafik akan muncul setelah ada minimal 2 riwayat perubahan harga.
            </div>
          ) : (
            <div style={{ height: '350px', width: '100%' }}>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={history} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
                  <XAxis 
                    dataKey="formattedDate" 
                    stroke="#9ca3af" 
                    fontSize={12} 
                    tickMargin={10} 
                    minTickGap={30}
                  />
                  <YAxis 
                    stroke="#9ca3af" 
                    fontSize={12} 
                    tickFormatter={(value) => `Rp${value / 1000}k`}
                    width={80}
                  />
                  <Tooltip 
                    contentStyle={{ borderRadius: '0.5rem', border: 'none', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)' }}
                    formatter={(value) => [`Rp ${value.toLocaleString('id-ID')}`, 'Harga']}
                    labelStyle={{ color: '#6b7280', marginBottom: '0.25rem' }}
                  />
                  <Line 
                    type="monotone" 
                    dataKey="hargaNum" 
                    stroke="#059669" 
                    strokeWidth={3}
                    dot={{ fill: '#059669', strokeWidth: 2, r: 4 }}
                    activeDot={{ r: 6, strokeWidth: 0 }}
                    animationDuration={1500}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
