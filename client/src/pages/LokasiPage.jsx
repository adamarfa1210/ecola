import { useState, useEffect } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('ecola_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default function LokasiPage() {
  const [lokasiList, setLokasiList] = useState([]);
  const [newAlamat, setNewAlamat] = useState('');
  const [newKoordinat, setNewKoordinat] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const fetchLokasi = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/lokasi');
      setLokasiList(res.data);
    } catch (err) {
      setError('Gagal memuat data lokasi.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLokasi();
  }, []);

  const handleAddLokasi = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!newAlamat || !newKoordinat) {
      setError('Alamat dan koordinat harus diisi.');
      return;
    }

    try {
      await api.post('/lokasi', { alamat: newAlamat, koordinat: newKoordinat });
      setSuccess('Lokasi berhasil ditambahkan!');
      setNewAlamat('');
      setNewKoordinat('');
      fetchLokasi();
    } catch (err) {
      setError(err.response?.data?.error || 'Gagal menambahkan lokasi.');
    }
  };

  return (
    <div style={{ padding: '2rem', fontFamily: 'Inter, sans-serif', backgroundColor: '#f9fafb', minHeight: '100vh', color: '#111827' }}>
      <header style={{ marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '1.875rem', fontWeight: 'bold', margin: '0 0 0.5rem 0' }}>Manajemen Lokasi</h1>
        <p style={{ color: '#6b7280', margin: 0, marginBottom: '1rem' }}>Kelola titik jemput untuk Pengumpul</p>
        
        <nav style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
          <Link to="/dashboard" style={{ padding: '0.5rem 1rem', backgroundColor: '#e5e7eb', color: '#1f2937', borderRadius: '0.375rem', textDecoration: 'none', fontWeight: '500' }}>Dashboard Admin</Link>
          <Link to="/lokasi" style={{ padding: '0.5rem 1rem', backgroundColor: '#3b82f6', color: 'white', borderRadius: '0.375rem', textDecoration: 'none', fontWeight: '500' }}>Manajemen Lokasi</Link>
          <Link to="/penugasan" style={{ padding: '0.5rem 1rem', backgroundColor: '#e5e7eb', color: '#1f2937', borderRadius: '0.375rem', textDecoration: 'none', fontWeight: '500' }}>Penugasan Pengumpul</Link>
        </nav>
      </header>

      {error && <div style={{ backgroundColor: '#fee2e2', color: '#b91c1c', padding: '1rem', borderRadius: '0.5rem', marginBottom: '1.5rem' }}>⚠️ {error}</div>}
      {success && <div style={{ backgroundColor: '#dcfce3', color: '#166534', padding: '1rem', borderRadius: '0.5rem', marginBottom: '1.5rem' }}>✅ {success}</div>}

      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 2fr)', gap: '2rem', alignItems: 'start' }}>
        
        {/* Left Column: Register New Location */}
        <div style={{ backgroundColor: 'white', padding: '1.5rem', borderRadius: '1rem', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)' }}>
          <h2 style={{ fontSize: '1.25rem', fontWeight: '600', marginBottom: '1.5rem' }}>📍 Tambah Lokasi Baru</h2>
          <form onSubmit={handleAddLokasi} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div>
              <label htmlFor="alamat" style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', marginBottom: '0.5rem', color: '#374151' }}>Alamat Lengkap</label>
              <textarea
                id="alamat"
                value={newAlamat}
                onChange={(e) => setNewAlamat(e.target.value)}
                placeholder="Misal: Jl. Sudirman No 123"
                rows="3"
                style={{ width: '100%', padding: '0.75rem', borderRadius: '0.5rem', border: '1px solid #d1d5db', outline: 'none', transition: 'border-color 0.2s', resize: 'vertical' }}
                required
              />
            </div>
            <div>
              <label htmlFor="koordinat" style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', marginBottom: '0.5rem', color: '#374151' }}>Koordinat (Lat, Lng)</label>
              <input
                id="koordinat"
                type="text"
                value={newKoordinat}
                onChange={(e) => setNewKoordinat(e.target.value)}
                placeholder="Misal: -6.2088, 106.8456"
                style={{ width: '100%', padding: '0.75rem', borderRadius: '0.5rem', border: '1px solid #d1d5db', outline: 'none', transition: 'border-color 0.2s' }}
                required
              />
            </div>
            <button 
              type="submit" 
              style={{ padding: '0.75rem', backgroundColor: '#3b82f6', color: 'white', fontWeight: '600', border: 'none', borderRadius: '0.5rem', cursor: 'pointer', transition: 'background-color 0.2s' }}
              onMouseOver={(e) => e.target.style.backgroundColor = '#2563eb'}
              onMouseOut={(e) => e.target.style.backgroundColor = '#3b82f6'}
            >
              Simpan Lokasi
            </button>
          </form>
        </div>

        {/* Right Column: List of Locations */}
        <div style={{ backgroundColor: 'white', padding: '1.5rem', borderRadius: '1rem', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)' }}>
          <h2 style={{ fontSize: '1.25rem', fontWeight: '600', marginBottom: '1.5rem' }}>Daftar Lokasi Terdaftar</h2>
          
          {loading ? (
             <div style={{ color: '#6b7280', padding: '1rem' }}>Memuat daftar lokasi...</div>
          ) : lokasiList.length === 0 ? (
             <div style={{ color: '#6b7280', padding: '1rem', backgroundColor: '#f9fafb', borderRadius: '0.5rem', textAlign: 'center' }}>
               Belum ada lokasi yang ditambahkan.
             </div>
          ) : (
             <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
               {lokasiList.map((lokasi) => (
                 <div key={lokasi.id} style={{ padding: '1rem', border: '1px solid #e5e7eb', borderRadius: '0.5rem', display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                   <div style={{ fontWeight: '600', color: '#111827' }}>Lokasi #{lokasi.id}</div>
                   <div style={{ color: '#374151', fontSize: '0.95rem' }}>{lokasi.alamat}</div>
                   <div style={{ color: '#6b7280', fontSize: '0.85rem', marginTop: '0.25rem' }}>🗺️ {lokasi.koordinat}</div>
                 </div>
               ))}
             </div>
          )}
        </div>

      </div>
    </div>
  );
}
