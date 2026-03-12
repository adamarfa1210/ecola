import { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import MapPicker from '../components/MapPicker';

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const googleData = location.state?.googleData;

  const [form, setForm] = useState({
    name: googleData?.name || '',
    ktp_number: '',
    phone_number: '',
    address: '',
    latitude: -6.2088,
    longitude: 106.8456,
    email: googleData?.email || '',
    password: '',
    confirm_password: '',
  });

  // Jika ada data dari Google, beritahu user
  useEffect(() => {
    if (googleData) {
      console.log('Pre-filled with Google data:', googleData);
    }
  }, [googleData]);

  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    // Clear field error on change
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  }

  function handleMapChange(lat, lng) {
    setForm((prev) => ({ ...prev, latitude: lat, longitude: lng }));
  }

  function validate() {
    const newErrors = {};

    if (!form.name.trim()) newErrors.name = 'Nama harus diisi.';
    if (!form.ktp_number.trim()) {
      newErrors.ktp_number = 'Nomor KTP harus diisi.';
    } else if (!/^\d+$/.test(form.ktp_number)) {
      newErrors.ktp_number = 'Nomor KTP hanya boleh berisi angka.';
    }
    if (!form.phone_number.trim()) newErrors.phone_number = 'No. telepon harus diisi.';
    if (!form.address.trim()) newErrors.address = 'Alamat harus diisi.';
    if (!form.email.trim()) {
      newErrors.email = 'Email harus diisi.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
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
      await register(form);
      setSuccessMsg('Registrasi berhasil! Silakan login.');
      setTimeout(() => navigate('/login'), 2000);
    } catch (err) {
      const msg = err.response?.data?.error || 'Terjadi kesalahan. Coba lagi.';
      setServerError(msg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="brand-header">
          <div className="brand-icon">E</div>
          <span className="brand-name">Ecola</span>
        </div>
        <h1>Buat Akun Baru</h1>
        <p className="subtitle">Daftarkan diri Anda untuk mulai menjual minyak bekas</p>

        {googleData && (
          <div className="alert alert-info" style={{ backgroundColor: 'rgba(59, 130, 246, 0.1)', color: '#60a5fa', border: '1px solid rgba(59, 130, 246, 0.2)', marginBottom: '1rem', padding: '0.75rem', borderRadius: '8px' }}>
            🔵 Login Google berhasil! Silakan lengkapi data profil lainnya untuk melanjutkan.
          </div>
        )}

        {serverError && <div className="alert alert-error">⚠️ {serverError}</div>}
        {successMsg && <div className="alert alert-success">✅ {successMsg}</div>}

        <form onSubmit={handleSubmit} noValidate>
          {/* Nama */}
          <div className="form-group">
            <label htmlFor="name">Nama Lengkap</label>
            <input
              id="name"
              name="name"
              type="text"
              placeholder="Masukkan nama lengkap"
              value={form.name}
              onChange={handleChange}
            />
            {errors.name && <div className="error-text">{errors.name}</div>}
          </div>

          {/* KTP & Phone */}
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="ktp_number">No. KTP</label>
              <input
                id="ktp_number"
                name="ktp_number"
                type="text"
                placeholder="Nomor KTP (angka)"
                value={form.ktp_number}
                onChange={handleChange}
                inputMode="numeric"
              />
              {errors.ktp_number && <div className="error-text">{errors.ktp_number}</div>}
            </div>
            <div className="form-group">
              <label htmlFor="phone_number">No. Telepon</label>
              <input
                id="phone_number"
                name="phone_number"
                type="tel"
                placeholder="08xxxxxxxxxx"
                value={form.phone_number}
                onChange={handleChange}
              />
              {errors.phone_number && <div className="error-text">{errors.phone_number}</div>}
            </div>
          </div>

          {/* Email */}
          <div className="form-group">
            <label htmlFor="email">Email</label>
            <input
              id="email"
              name="email"
              type="email"
              placeholder="nama@email.com"
              value={form.email}
              onChange={handleChange}
            />
            {errors.email && <div className="error-text">{errors.email}</div>}
          </div>

          {/* Alamat */}
          <div className="form-group">
            <label htmlFor="address">Alamat</label>
            <input
              id="address"
              name="address"
              type="text"
              placeholder="Masukkan alamat lengkap"
              value={form.address}
              onChange={handleChange}
            />
            {errors.address && <div className="error-text">{errors.address}</div>}
          </div>

          {/* Google Map Picker */}
          <div className="form-group">
            <label>Lokasi di Peta</label>
            <MapPicker
              lat={form.latitude}
              lng={form.longitude}
              onLocationChange={handleMapChange}
            />
            <p className="map-hint">📍 Geser pin untuk menentukan titik lokasi Anda</p>
          </div>

          {/* Password */}
          <div className="form-group">
            <label htmlFor="password">Password</label>
            <div className="password-wrapper">
              <input
                id="password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                placeholder="Minimal 8 karakter"
                value={form.password}
                onChange={handleChange}
              />
              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword(!showPassword)}
                tabIndex={-1}
              >
                {showPassword ? '🙈' : '👁️'}
              </button>
            </div>
            {errors.password && <div className="error-text">{errors.password}</div>}
          </div>

          {/* Confirm Password */}
          <div className="form-group">
            <label htmlFor="confirm_password">Konfirmasi Password</label>
            <div className="password-wrapper">
              <input
                id="confirm_password"
                name="confirm_password"
                type={showConfirm ? 'text' : 'password'}
                placeholder="Ulangi password"
                value={form.confirm_password}
                onChange={handleChange}
              />
              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowConfirm(!showConfirm)}
                tabIndex={-1}
              >
                {showConfirm ? '🙈' : '👁️'}
              </button>
            </div>
            {errors.confirm_password && <div className="error-text">{errors.confirm_password}</div>}
          </div>

          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? <><span className="spinner"></span> Mendaftar...</> : 'Daftar Sekarang'}
          </button>
        </form>

        <div className="auth-footer">
          Sudah punya akun? <Link to="/login">Masuk di sini</Link>
        </div>
      </div>
    </div>
  );
}
