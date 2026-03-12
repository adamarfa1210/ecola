import { useState, useEffect } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3000/api',
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default function JadwalManagementPage() {
  const [lokasiList, setLokasiList] = useState([]);
  const [pengumpulTersedia, setPengumpulTersedia] = useState([]);
  
  // Form Tambah Lokasi
  const [newNamaLokasi, setNewNamaLokasi] = useState('');
  const [newKoordinat, setNewKoordinat] = useState('');
  
  // Modal Penugasan
  const [showModal, setShowModal] = useState(false);
  const [modalData, setModalData] = useState({ id_lokasi: '', nama_lokasi: '', shift: '' });
  const [selectedPengumpul, setSelectedPengumpul] = useState('');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const fetchData = async () => {
    setLoading(true);
    setError('');
    try {
      const resLokasi = await api.get('/jadwal/lokasi');
      setLokasiList(resLokasi.data);

      const resPengumpul = await api.get('/jadwal/pengumpul-available');
      setPengumpulTersedia(resPengumpul.data);
    } catch (err) {
      setError('Gagal memuat data jadwal.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleAddLokasi = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    try {
      await api.post('/jadwal/lokasi', { nama_lokasi: newNamaLokasi, koordinat: newKoordinat });
      setSuccess('Lokasi berhasil ditambahkan!');
      setNewNamaLokasi('');
      setNewKoordinat('');
      fetchData();
    } catch (err) {
      setError(err.response?.data?.error || 'Gagal menambahkan lokasi.');
    }
  };

  const openAssignModal = (id_lokasi, nama_lokasi, shift) => {
    setModalData({ id_lokasi, nama_lokasi, shift });
    setSelectedPengumpul('');
    setShowModal(true);
    setError('');
    setSuccess('');
  };

  const handleAssignShift = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!selectedPengumpul) {
      setError('Pilih pengumpul terlebih dahulu.');
      return;
    }

    try {
      await api.post('/jadwal/assign', {
        id_lokasi: modalData.id_lokasi,
        id_pengumpul: selectedPengumpul,
        shift: modalData.shift
      });
      setSuccess('Pengumpul berhasil ditugaskan!');
      setShowModal(false);
      fetchData();
    } catch (err) {
      setError(err.response?.data?.error || 'Gagal menugaskan pengumpul.');
    }
  };

  return (
    <div style={{ padding: '2rem', fontFamily: 'Inter, sans-serif', backgroundColor: '#f9fafb', minHeight: '100vh', color: '#111827' }}>
      <header style={{ marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '1.875rem', fontWeight: 'bold', margin: '0 0 0.5rem 0' }}>Manajemen Jadwal & Lokasi</h1>
        <p style={{ color: '#6b7280', margin: 0, marginBottom: '1rem' }}>Atur titik lokasi dan shift kerja Pengumpul</p>
        <nav style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
          <Link to="/admin/dashboard" style={{ padding: '0.5rem 1rem', backgroundColor: '#e5e7eb', color: '#1f2937', borderRadius: '0.375rem', textDecoration: 'none', fontWeight: '500' }}>← Kembali ke Dashboard</Link>
        </nav>
      </header>

      {error && <div style={{ backgroundColor: '#fee2e2', color: '#b91c1c', padding: '1rem', borderRadius: '0.5rem', marginBottom: '1.5rem' }}>⚠️ {error}</div>}
      {success && <div style={{ backgroundColor: '#dcfce3', color: '#166534', padding: '1rem', borderRadius: '0.5rem', marginBottom: '1.5rem' }}>✅ {success}</div>}

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '2rem', alignItems: 'start' }}>
        
        {/* Left Column: Register New Location */}
        <div style={{ backgroundColor: 'white', padding: '1.5rem', borderRadius: '1rem', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)' }}>
          <h2 style={{ fontSize: '1.25rem', fontWeight: '600', marginBottom: '1.5rem' }}>📍 Tambah Lokasi Baru</h2>
          <form onSubmit={handleAddLokasi} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', marginBottom: '0.5rem', color: '#374151' }}>Nama Lokasi / Alamat</label>
              <textarea
                value={newNamaLokasi}
                onChange={(e) => setNewNamaLokasi(e.target.value)}
                placeholder="Misal: Pengepul Blok A"
                rows="3"
                style={{ width: '100%', padding: '0.75rem', borderRadius: '0.5rem', border: '1px solid #d1d5db', outline: 'none', resize: 'vertical' }}
                required
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', marginBottom: '0.5rem', color: '#374151' }}>Koordinat (Lat, Lng)</label>
              <input
                type="text"
                value={newKoordinat}
                onChange={(e) => setNewKoordinat(e.target.value)}
                placeholder="Misal: -6.2088, 106.8456"
                style={{ width: '100%', padding: '0.75rem', borderRadius: '0.5rem', border: '1px solid #d1d5db', outline: 'none' }}
                required
              />
            </div>
            <button 
              type="submit" 
              style={{ padding: '0.75rem', backgroundColor: '#3b82f6', color: 'white', fontWeight: '600', border: 'none', borderRadius: '0.5rem', cursor: 'pointer' }}
            >
              Simpan Lokasi
            </button>
          </form>
        </div>

        {/* Right Column: Screening View */}
        <div style={{ backgroundColor: 'white', padding: '1.5rem', borderRadius: '1rem', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)' }}>
          <h2 style={{ fontSize: '1.25rem', fontWeight: '600', marginBottom: '1.5rem' }}>Screening Lokasi & Shift</h2>
          
          {loading ? (
             <div style={{ color: '#6b7280' }}>Memuat data...</div>
          ) : lokasiList.length === 0 ? (
             <div style={{ color: '#6b7280', padding: '2rem', textAlign: 'center', backgroundColor: '#f9fafb', borderRadius: '0.5rem' }}>Belum ada lokasi terdaftar.</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              {lokasiList.map(lokasi => (
                <div key={lokasi.id_lokasi} style={{ border: '1px solid #e5e7eb', borderRadius: '0.75rem', overflow: 'hidden' }}>
                  {/* Header Lokasi */}
                  <div style={{ backgroundColor: '#f9fafb', padding: '1rem', borderBottom: '1px solid #e5e7eb', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <h3 style={{ margin: 0, fontSize: '1.125rem', fontWeight: '600', color: '#111827' }}>{lokasi.nama_lokasi}</h3>
                      <div style={{ fontSize: '0.85rem', color: '#6b7280', marginTop: '0.25rem' }}>ID: {lokasi.id_lokasi} &bull; 🗺️ {lokasi.koordinat}</div>
                    </div>
                  </div>
                  
                  {/* Shifts Grid */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1px', backgroundColor: '#e5e7eb' }}>
                    
                    {['Shift 1', 'Shift 2'].map(shiftName => {
                      const shiftData = lokasi.shifts[shiftName];
                      const isFilled = shiftData && shiftData.id_pengumpul;
                      
                      return (
                        <div key={shiftName} style={{ backgroundColor: 'white', padding: '1rem' }}>
                          <div style={{ fontWeight: '500', marginBottom: '0.5rem', color: '#374151' }}>{shiftName}</div>
                          {isFilled ? (
                            <div style={{ display: 'inline-block', padding: '0.5rem 0.75rem', backgroundColor: '#dcfce3', color: '#166534', borderRadius: '0.5rem', fontSize: '0.875rem', width: '100%', boxSizing: 'border-box' }}>
                              <div style={{ fontWeight: '600' }}>✅ Sudah Terisi</div>
                              <div style={{ marginTop: '0.25rem' }}>{shiftData.nama} ({shiftData.id_pengumpul})</div>
                            </div>
                          ) : (
                            <div>
                               <div style={{ display: 'inline-block', padding: '0.25rem 0.5rem', backgroundColor: '#fee2e2', color: '#991b1b', borderRadius: '9999px', fontSize: '0.75rem', fontWeight: '600', marginBottom: '0.75rem' }}>Kosong</div>
                               <button
                                 onClick={() => openAssignModal(lokasi.id_lokasi, lokasi.nama_lokasi, shiftName)}
                                 style={{ display: 'block', width: '100%', padding: '0.5rem', backgroundColor: '#f3f4f6', color: '#374151', border: '1px solid #d1d5db', borderRadius: '0.375rem', cursor: 'pointer', fontWeight: '500', fontSize: '0.875rem' }}
                               >
                                 + Tugaskan Pengumpul
                               </button>
                            </div>
                          )}
                        </div>
                      );
                    })}

                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Modal Assignment */}
      {showModal && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50, padding: '1rem' }}>
          <div style={{ backgroundColor: 'white', padding: '2rem', borderRadius: '1rem', width: '100%', maxWidth: '500px', boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)' }}>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 'bold', marginBottom: '1rem' }}>Tugaskan Pengumpul</h2>
            <div style={{ marginBottom: '1.5rem', fontSize: '0.95rem', color: '#4b5563', backgroundColor: '#f9fafb', padding: '1rem', borderRadius: '0.5rem' }}>
              <div><strong>Lokasi:</strong> {modalData.nama_lokasi}</div>
              <div style={{ marginTop: '0.25rem' }}><strong>Shift:</strong> {modalData.shift}</div>
            </div>

            <form onSubmit={handleAssignShift}>
              <div style={{ marginBottom: '1.5rem' }}>
                <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', marginBottom: '0.5rem', color: '#374151' }}>Pilih Pengumpul (Yang Tersedia)</label>
                <select
                  value={selectedPengumpul}
                  onChange={(e) => setSelectedPengumpul(e.target.value)}
                  style={{ width: '100%', padding: '0.75rem', borderRadius: '0.5rem', border: '1px solid #d1d5db', outline: 'none', backgroundColor: 'white' }}
                  required
                >
                  <option value="" disabled>-- Pilih Pengumpul --</option>
                  {pengumpulTersedia.map(p => (
                    <option key={p.user_id} value={p.user_id}>{p.nama} ({p.user_id})</option>
                  ))}
                </select>
                {pengumpulTersedia.length === 0 && (
                  <p style={{ color: '#ef4444', fontSize: '0.85rem', marginTop: '0.5rem' }}>Tidak ada pengumpul yang sedang nganggur.</p>
                )}
              </div>
              
              <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
                <button 
                  type="button" 
                  onClick={() => setShowModal(false)}
                  style={{ padding: '0.75rem 1.5rem', backgroundColor: '#e5e7eb', color: '#374151', fontWeight: '500', border: 'none', borderRadius: '0.5rem', cursor: 'pointer' }}
                >
                  Batal
                </button>
                <button 
                  type="submit" 
                  disabled={pengumpulTersedia.length === 0}
                  style={{ padding: '0.75rem 1.5rem', backgroundColor: '#3b82f6', color: 'white', fontWeight: '600', border: 'none', borderRadius: '0.5rem', cursor: pengumpulTersedia.length === 0 ? 'not-allowed' : 'pointer', opacity: pengumpulTersedia.length === 0 ? 0.5 : 1 }}
                >
                  Simpan Tugas
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
