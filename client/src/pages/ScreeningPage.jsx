import { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { Link, useNavigate } from 'react-router-dom';

export default function ScreeningPage() {
  const { user, token } = useAuth();
  const navigate = useNavigate();
  
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Redirect if not SUPER_ADMIN
  useEffect(() => {
    if (user && user.role !== 'SUPER_ADMIN') {
      navigate('/dashboard');
    }
  }, [user, navigate]);

  const fetchUsers = async (searchQuery = '') => {
    setLoading(true);
    setError('');
    try {
      const res = await axios.get(`/api/user/screening`, {
        params: { search: searchQuery },
        headers: { Authorization: `Bearer ${token}` }
      });
      setUsers(res.data.users);
    } catch (err) {
      setError(err.response?.data?.error || 'Gagal memuat data screening.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, [token]);

  const handleSearch = (e) => {
    e.preventDefault();
    fetchUsers(search);
  };

  const handleDelete = async (userId, nama) => {
    if (!window.confirm(`Apakah Anda yakin ingin menghapus akun ${nama} (${userId})? Tindakan ini tidak dapat dibatalkan.`)) {
      return;
    }

    setSuccess('');
    setError('');
    try {
      await axios.delete(`/api/user/${userId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setSuccess(`Akun ${nama} berhasil dihapus.`);
      // Refresh list
      fetchUsers(search);
    } catch (err) {
      setError(err.response?.data?.error || 'Gagal menghapus akun.');
    }
  };

  if (user?.role !== 'SUPER_ADMIN') {
    return null; // Prevents flashing before redirect
  }

  return (
    <div className="dashboard-layout">
      {/* Navigation */}
      <nav className="dashboard-nav">
        <div className="brand-header">
          <Link to="/dashboard" style={{ textDecoration: 'none', color: 'inherit', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div className="brand-icon">E</div>
            <span className="brand-name">Ecola</span>
          </Link>
        </div>
        <div className="nav-user">
          <div className="user-info">
             <div className="user-name">{user?.name}</div>
             <div className="user-role">{user?.role}</div>
          </div>
          <div className="avatar">{user?.name?.charAt(0)?.toUpperCase()}</div>
        </div>
      </nav>

      {/* Content */}
      <div className="dashboard-content">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
          <h1>Screening Pengguna</h1>
          <Link to="/dashboard" className="btn btn-outline">Kembali ke Dashboard</Link>
        </div>

        {error && <div className="alert alert-error" style={{ marginBottom: '1rem' }}>⚠️ {error}</div>}
        {success && <div className="alert alert-success" style={{ marginBottom: '1rem' }}>✅ {success}</div>}

        <div className="auth-card" style={{ maxWidth: '100%', margin: '0 0 2rem 0' }}>
          <form onSubmit={handleSearch} style={{ display: 'flex', gap: '1rem', marginBottom: '1.5rem' }}>
            <input 
              type="text" 
              placeholder="Cari berdasarkan Nama atau User ID..." 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ flex: 1, padding: '0.75rem', borderRadius: '0.375rem', border: '1px solid #d1d5db', backgroundColor: '#f9fafb', color: '#111827' }}
            />
            <button type="submit" className="btn btn-primary">Cari</button>
            {search && (
              <button type="button" className="btn btn-outline" onClick={() => { setSearch(''); fetchUsers(''); }}>Reset</button>
            )}
          </form>

          {loading ? (
            <div style={{ textAlign: 'center', padding: '2rem' }}>
              <span className="spinner"></span> Memuat data...
            </div>
          ) : users.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '2rem', color: '#9ca3af' }}>
              Tidak ada pengguna yang ditemukan.
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid #374151' }}>
                    <th style={{ padding: '0.75rem', color: '#9ca3af', fontWeight: '500' }}>User ID</th>
                    <th style={{ padding: '0.75rem', color: '#9ca3af', fontWeight: '500' }}>Nama</th>
                    <th style={{ padding: '0.75rem', color: '#9ca3af', fontWeight: '500' }}>Email</th>
                    <th style={{ padding: '0.75rem', color: '#9ca3af', fontWeight: '500' }}>Peran</th>
                    <th style={{ padding: '0.75rem', color: '#9ca3af', fontWeight: '500', textAlign: 'center' }}>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map(u => (
                    <tr key={u.id} style={{ borderBottom: '1px solid #1f2937' }}>
                      <td style={{ padding: '0.75rem' }}><code style={{ background: '#374151', padding: '0.2rem 0.4rem', borderRadius: '0.25rem' }}>{u.user_id}</code></td>
                      <td style={{ padding: '0.75rem', fontWeight: '500' }}>{u.nama}</td>
                      <td style={{ padding: '0.75rem', color: '#d1d5db' }}>{u.email}</td>
                      <td style={{ padding: '0.75rem' }}>
                        <span style={{ 
                          padding: '0.25rem 0.5rem', 
                          borderRadius: '9999px', 
                          fontSize: '0.75rem', 
                          fontWeight: '500',
                          backgroundColor: u.peran === 'SUPER_ADMIN' ? '#7e22ce' : u.peran === 'ADMIN' ? '#1e3a8a' : '#14532d',
                          color: u.peran === 'SUPER_ADMIN' ? '#f3e8ff' : u.peran === 'ADMIN' ? '#bfdbfe' : '#bbf7d0'
                        }}>
                          {u.peran}
                        </span>
                      </td>
                      <td style={{ padding: '0.75rem', textAlign: 'center' }}>
                        <button 
                          onClick={() => handleDelete(u.user_id, u.nama)}
                          style={{
                            background: '#ef4444',
                            color: 'white',
                            border: 'none',
                            padding: '0.5rem 0.75rem',
                            borderRadius: '0.375rem',
                            cursor: 'pointer',
                            fontSize: '0.875rem',
                            fontWeight: '500'
                          }}
                        >
                          Hapus Akun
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
    </div>
  );
}
