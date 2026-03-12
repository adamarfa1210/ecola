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

export default function PenugasanPage() {
  const [lokasiList, setLokasiList] = useState([]);
  const [pengumpulList, setPengumpulList] = useState([]);
  
  const [selectedTanggal, setSelectedTanggal] = useState(new Date().toISOString().split('T')[0]);
  const [selectedLokasi, setSelectedLokasi] = useState('');
  const [selectedShift, setSelectedShift] = useState('1');
  const [selectedPengumpul, setSelectedPengumpul] = useState('');
  
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const fetchData = async () => {
    setLoading(true);
    setError('');
    try {
      // Fetch locations
      const resLokasi = await api.get('/lokasi');
      setLokasiList(resLokasi.data);

      // Fetch pengumpul status for selected date
      const resPengumpul = await api.get(`/penugasan/status?tanggal=${selectedTanggal}`);
      setPengumpulList(resPengumpul.data);
    } catch (err) {
      setError('Gagal memuat data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [selectedTanggal]);

  const handleAssign = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!selectedLokasi || !selectedPengumpul) {
      setError('Pilih lokasi dan pengumpul terlebih dahulu.');
      return;
    }

    try {
      await api.post('/penugasan', {
        id_lokasi: selectedLokasi,
        pengumpul_id: selectedPengumpul,
        tanggal: selectedTanggal,
        shift: selectedShift
      });
      
      setSuccess('Pengumpul berhasil ditugaskan!');
      setSelectedPengumpul(''); // Reset selection
      fetchData(); // Refresh list to update "Kosong" status
    } catch (err) {
      setError(err.response?.data?.error || 'Gagal membuat penugasan.');
    }
  };

  return (
    <div style={{ padding: '2rem', fontFamily: 'Inter, sans-serif', backgroundColor: '#f9fafb', minHeight: '100vh', color: '#111827' }}>
      <header style={{ marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '1.875rem', fontWeight: 'bold', margin: '0 0 0.5rem 0' }}>Penugasan Pengumpul</h1>
        <p style={{ color: '#6b7280', margin: 0, marginBottom: '1rem' }}>Atur jadwal dan lokasi shift kerja Pengumpul</p>
        
        <nav style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
          <Link to="/dashboard" style={{ padding: '0.5rem 1rem', backgroundColor: '#e5e7eb', color: '#1f2937', borderRadius: '0.375rem', textDecoration: 'none', fontWeight: '500' }}>Dashboard Admin</Link>
          <Link to="/lokasi" style={{ padding: '0.5rem 1rem', backgroundColor: '#e5e7eb', color: '#1f2937', borderRadius: '0.375rem', textDecoration: 'none', fontWeight: '500' }}>Manajemen Lokasi</Link>
          <Link to="/penugasan" style={{ padding: '0.5rem 1rem', backgroundColor: '#3b82f6', color: 'white', borderRadius: '0.375rem', textDecoration: 'none', fontWeight: '500' }}>Penugasan Pengumpul</Link>
        </nav>
      </header>

      {error && <div style={{ backgroundColor: '#fee2e2', color: '#b91c1c', padding: '1rem', borderRadius: '0.5rem', marginBottom: '1.5rem' }}>⚠️ {error}</div>}
      {success && <div style={{ backgroundColor: '#dcfce3', color: '#166534', padding: '1rem', borderRadius: '0.5rem', marginBottom: '1.5rem' }}>✅ {success}</div>}

      <div style={{ backgroundColor: 'white', padding: '1.5rem', borderRadius: '1rem', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)', marginBottom: '2rem' }}>
        <h2 style={{ fontSize: '1.25rem', fontWeight: '600', marginBottom: '1.5rem' }}>Beri Penugasan Baru</h2>
        
        <form onSubmit={handleAssign} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1.5rem', alignItems: 'end' }}>
          
          <div>
            <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', marginBottom: '0.5rem', color: '#374151' }}>Tanggal Penugasan</label>
            <input
              type="date"
              value={selectedTanggal}
              onChange={(e) => setSelectedTanggal(e.target.value)}
              style={{ width: '100%', padding: '0.75rem', borderRadius: '0.5rem', border: '1px solid #d1d5db', outline: 'none' }}
              required
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', marginBottom: '0.5rem', color: '#374151' }}>Pilih Lokasi</label>
            <select
              value={selectedLokasi}
              onChange={(e) => setSelectedLokasi(e.target.value)}
              style={{ width: '100%', padding: '0.75rem', borderRadius: '0.5rem', border: '1px solid #d1d5db', outline: 'none', backgroundColor: 'white' }}
              required
            >
              <option value="" disabled>-- Pilih Lokasi --</option>
              {lokasiList.map(l => (
                <option key={l.id} value={l.id}>{l.alamat}</option>
              ))}
            </select>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', marginBottom: '0.5rem', color: '#374151' }}>Pilih Shift</label>
            <select
              value={selectedShift}
              onChange={(e) => setSelectedShift(e.target.value)}
              style={{ width: '100%', padding: '0.75rem', borderRadius: '0.5rem', border: '1px solid #d1d5db', outline: 'none', backgroundColor: 'white' }}
              required
            >
              <option value="1">Shift 1 (08:00 - 13:00)</option>
              <option value="2">Shift 2 (13:00 - 17:00)</option>
            </select>
          </div>

          <button 
            type="submit" 
            style={{ padding: '0.75rem', backgroundColor: '#3b82f6', color: 'white', fontWeight: '600', border: 'none', borderRadius: '0.5rem', cursor: 'pointer', height: '42px' }}
          >
            Tugaskan
          </button>
        </form>
      </div>

      <div style={{ backgroundColor: 'white', padding: '1.5rem', borderRadius: '1rem', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)' }}>
        <h2 style={{ fontSize: '1.25rem', fontWeight: '600', marginBottom: '1.5rem' }}>Daftar Pengumpul & Status ({selectedTanggal})</h2>
        
        {loading ? (
           <div style={{ color: '#6b7280' }}>Memuat data pengumpul...</div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
              <thead>
                <tr style={{ backgroundColor: '#f3f4f6', color: '#374151', fontSize: '0.875rem' }}>
                  <th style={{ padding: '1rem' }}>ID & Nama</th>
                  <th style={{ padding: '1rem' }}>Status Penugasan</th>
                  <th style={{ padding: '1rem' }}>Aksi (Pilih)</th>
                </tr>
              </thead>
              <tbody>
                {pengumpulList.map(p => (
                  <tr key={p.user_id} style={{ borderBottom: '1px solid #e5e7eb' }}>
                    <td style={{ padding: '1rem' }}>
                      <div style={{ fontWeight: '600', color: '#111827' }}>{p.nama}</div>
                      <div style={{ fontSize: '0.85rem', color: '#6b7280' }}>ID: {p.user_id}</div>
                    </td>
                    <td style={{ padding: '1rem' }}>
                      {p.status === 'Kosong' ? (
                         <span style={{ display: 'inline-block', padding: '0.25rem 0.5rem', backgroundColor: '#dcfce3', color: '#166534', borderRadius: '9999px', fontSize: '0.85rem', fontWeight: '500' }}>Kosong</span>
                      ) : (
                         <span style={{ display: 'inline-block', padding: '0.25rem 0.5rem', backgroundColor: '#fee2e2', color: '#991b1b', borderRadius: '9999px', fontSize: '0.85rem', fontWeight: '500' }}>Tidak Kosong (Shift {p.assigned_shift})</span>
                      )}
                    </td>
                    <td style={{ padding: '1rem' }}>
                      <button
                        type="button"
                        disabled={p.status !== 'Kosong'}
                        onClick={() => setSelectedPengumpul(p.user_id)}
                        style={{ 
                          padding: '0.5rem 1rem', 
                          backgroundColor: selectedPengumpul === p.user_id ? '#059669' : (p.status !== 'Kosong' ? '#d1d5db' : '#3b82f6'), 
                          color: 'white', 
                          border: 'none', 
                          borderRadius: '0.375rem', 
                          cursor: p.status !== 'Kosong' ? 'not-allowed' : 'pointer',
                          fontWeight: '500',
                          fontSize: '0.875rem'
                        }}
                      >
                        {selectedPengumpul === p.user_id ? 'Telah Dipilih' : 'Pilih Ini'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

    </div>
  );
}
