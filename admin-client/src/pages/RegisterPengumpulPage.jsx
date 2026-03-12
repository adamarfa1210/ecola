import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function RegisterPengumpulPage() {
  const { registerPengumpul } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    ktp_number: '',
    phone_number: '',
    address: '',
    email: '',
    password: '',
    confirm_password: '',
    role: 'PENGUMPUL',
  });

  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  }

  function validate() {
    const newErrors = {};

    if (!form.name.trim()) newErrors.name = 'Nama harus diisi.';
    if (!form.ktp_number.trim()) {
      newErrors.ktp_number = 'Nomor KTP harus diisi.';
    } else if (!/^\\d+$/.test(form.ktp_number)) {
      newErrors.ktp_number = 'Nomor KTP hanya boleh berisi angka.';
    }
    if (!form.phone_number.trim()) newErrors.phone_number = 'No. telepon harus diisi.';
    if (!form.address.trim()) newErrors.address = 'Alamat harus diisi.';
    if (!form.email.trim()) {
      newErrors.email = 'Email harus diisi.';
    } else if (!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(form.email)) {
      newErrors.email = 'Format email tidak valid.';
    }
    if (!form.password) {
      newErrors.password = 'Password harus diisi.';
    } else if (form.password.length < 8) {
      newErrors.password = 'Password minimal 8 karakter.';
    }
    if (!form.confirm_password) {
      newErrors.confirm_password = 'Konfirmasi password harus diisi.';
    } else if (form.password !== form.confirm_password) {
      newErrors.confirm_password = 'Password tidak cocok.';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setServerError('');
    setSuccessMsg('');

    if (!validate()) return;

    setLoading(true);
    try {
      await registerPengumpul(form);
      setSuccessMsg(`Registrasi ${form.role} berhasil!`);
      // Reset form on success
      setForm({
        name: '', ktp_number: '', phone_number: '', address: '', email: '', password: '', confirm_password: '', role: 'PENGUMPUL'
      });
    } catch (err) {
      const msg = err.response?.data?.error || 'Terjadi kesalahan. Coba lagi.';
      setServerError(msg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ padding: '2rem', fontFamily: 'Inter, sans-serif', backgroundColor: '#f9fafb', minHeight: '100vh', color: '#111827' }}>
      <header style={{ marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '1.875rem', fontWeight: 'bold', margin: '0 0 0.5rem 0' }}>Dashboard Admin</h1>
        <p style={{ color: '#6b7280', margin: 0, marginBottom: '1rem' }}>Kelola sistem Ecola</p>
        
        <nav style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
          <Link to="/admin/dashboard" style={{ padding: '0.5rem 1rem', backgroundColor: '#e5e7eb', color: '#1f2937', borderRadius: '0.375rem', textDecoration: 'none', fontWeight: '500' }}>Dashboard Harga</Link>
          <Link to="/admin/register-pengumpul" style={{ padding: '0.5rem 1rem', backgroundColor: '#3b82f6', color: 'white', borderRadius: '0.375rem', textDecoration: 'none', fontWeight: '500' }}>Pendaftaran Internal</Link>
          <Link to="/admin/lokasi" style={{ padding: '0.5rem 1rem', backgroundColor: '#e5e7eb', color: '#1f2937', borderRadius: '0.375rem', textDecoration: 'none', fontWeight: '500' }}>Manajemen Lokasi</Link>
          <Link to="/admin/penugasan" style={{ padding: '0.5rem 1rem', backgroundColor: '#e5e7eb', color: '#1f2937', borderRadius: '0.375rem', textDecoration: 'none', fontWeight: '500' }}>Penugasan Pengumpul</Link>
        </nav>
      </header>
      
      <div className="auth-card" style={{ maxWidth: '600px', margin: '0 auto' }}>
        <div className="brand-header">
          <div className="brand-icon" style={{ backgroundColor: '#f59e0b' }}>E</div>
          <span className="brand-name">Ecola Admin</span>
        </div>
        <h1>Pendaftaran Internal</h1>
        <p className="subtitle">Formulir untuk mendaftarkan akun Pengumpul, Admin, atau Super Admin.</p>

        {serverError && <div className="alert alert-error" style={{ marginBottom: '1rem' }}>⚠️ {serverError}</div>}
        {successMsg && <div className="alert alert-success" style={{ marginBottom: '1rem' }}>✅ {successMsg}</div>}


        <form onSubmit={handleSubmit} noValidate>
          <div className="form-group">
            <label htmlFor="role">Role (Peran)</label>
            <select id="role" name="role" value={form.role} onChange={handleChange} style={{ width: '100%', padding: '0.75rem', borderRadius: '0.375rem', border: '1px solid #d1d5db', backgroundColor: '#f9fafb', color: '#111827', fontSize: '1rem', marginBottom: '0.5rem' }}>
              <option value="PENGUMPUL">Pengumpul</option>
              <option value="ADMIN">Admin</option>
              <option value="SUPER_ADMIN">Super Admin</option>
            </select>
            {errors.role && <div className="error-text">{errors.role}</div>}
          </div>

          <div className="form-group">
            <label htmlFor="name">Nama Lengkap</label>
            <input id="name" name="name" type="text" placeholder="Masukkan nama lengkap" value={form.name} onChange={handleChange} />
            {errors.name && <div className="error-text">{errors.name}</div>}
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="ktp_number">No. KTP</label>
              <input id="ktp_number" name="ktp_number" type="text" placeholder="Nomor KTP (angka)" value={form.ktp_number} onChange={handleChange} inputMode="numeric" />
              {errors.ktp_number && <div className="error-text">{errors.ktp_number}</div>}
            </div>
            <div className="form-group">
              <label htmlFor="phone_number">No. Telepon</label>
              <input id="phone_number" name="phone_number" type="tel" placeholder="08xxxxxxxxxx" value={form.phone_number} onChange={handleChange} />
              {errors.phone_number && <div className="error-text">{errors.phone_number}</div>}
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="email">Email</label>
            <input id="email" name="email" type="email" placeholder="nama@email.com" value={form.email} onChange={handleChange} />
            {errors.email && <div className="error-text">{errors.email}</div>}
          </div>

          <div className="form-group">
            <label htmlFor="address">Alamat</label>
            <input id="address" name="address" type="text" placeholder="Masukkan alamat lengkap" value={form.address} onChange={handleChange} />
            {errors.address && <div className="error-text">{errors.address}</div>}
          </div>

          <div className="form-group">
            <label htmlFor="password">Password Default</label>
            <div className="password-wrapper">
              <input id="password" name="password" type={showPassword ? 'text' : 'password'} placeholder="Minimal 8 karakter" value={form.password} onChange={handleChange} />
              <button type="button" className="password-toggle" onClick={() => setShowPassword(!showPassword)} tabIndex={-1}>
                {showPassword ? '🙈' : '👁️'}
              </button>
            </div>
            {errors.password && <div className="error-text">{errors.password}</div>}
          </div>

          <div className="form-group">
            <label htmlFor="confirm_password">Konfirmasi Password Default</label>
            <div className="password-wrapper">
              <input id="confirm_password" name="confirm_password" type={showConfirm ? 'text' : 'password'} placeholder="Ulangi password" value={form.confirm_password} onChange={handleChange} />
              <button type="button" className="password-toggle" onClick={() => setShowConfirm(!showConfirm)} tabIndex={-1}>
                {showConfirm ? '🙈' : '👁️'}
              </button>
            </div>
            {errors.confirm_password && <div className="error-text">{errors.confirm_password}</div>}
          </div>

          <button type="submit" className="btn btn-primary" disabled={loading} style={{ backgroundColor: '#f59e0b', borderColor: '#d97706' }}>
            {loading ? <><span className="spinner"></span> Mendaftarkan...</> : 'Daftarkan Akun'}
          </button>
        </form>
      </div>
    </div>
  );
}
