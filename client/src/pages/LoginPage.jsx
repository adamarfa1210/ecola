import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { GoogleLogin } from '@react-oauth/google';

export default function LoginPage() {
  const { login, googleLogin } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('USER');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleGoogleSuccess = async (credentialResponse) => {
    setError('');
    setLoading(true);
    try {
      const result = await googleLogin(credentialResponse.credential);
      if (result.isNewUser) {
        // Arahkan ke register dengan data Google
        navigate('/register', { state: { googleData: result.googleData } });
      } else {
        // Berhasil login
        navigate('/dashboard');
      }
    } catch (err) {
      setError('Login Google gagal. Coba lagi.');
    } finally {
      setLoading(false);
    }
  };

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (!email.trim() || !password) {
      setError('Email dan password harus diisi.');
      return;
    }

    setLoading(true);
    try {
      await login(email, password, role);
      navigate('/dashboard');
    } catch (err) {
      const msg = err.response?.data?.error || 'Login gagal. Coba lagi.';
      setError(msg);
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
        <h1>Masuk ke Akun</h1>
        <p className="subtitle">Selamat datang kembali! Silakan masuk ke akun Anda.</p>

        {error && <div className="alert alert-error">⚠️ {error}</div>}

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-group">
            <label htmlFor="email">Email</label>
            <input
              id="email"
              type="email"
              placeholder="nama@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label htmlFor="password">Password</label>
            <div className="password-wrapper">
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                placeholder="Masukkan password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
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
          </div>

          <div className="form-group">
            <label htmlFor="role">Masuk Sebagai</label>
            <select
              id="role"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="role-selector"
              style={{ padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-color)', color: 'var(--text-color)', width: '100%' }}
            >
              <option value="USER" style={{ color: '#000' }}>UMKM (User)</option>
              <option value="PENGUMPUL" style={{ color: '#000' }}>Pengumpul</option>
              <option value="ADMIN" style={{ color: '#000' }}>Admin</option>
              <option value="SUPER_ADMIN" style={{ color: '#000' }}>Super Admin</option>
              <option value="OWNER" style={{ color: '#000' }}>Owner</option>
            </select>
          </div>

          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? <><span className="spinner"></span> Masuk...</> : 'Masuk'}
          </button>
        </form>

        <div className="divider" style={{ margin: '1.5rem 0', textAlign: 'center', opacity: 0.5 }}>atau masuk dengan</div>

        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <GoogleLogin
            onSuccess={handleGoogleSuccess}
            onError={() => setError('Google Login Error')}
            useOneTap
            theme="filled_black"
            shape="pill"
          />
        </div>

        <div className="auth-footer">
          Belum punya akun? <Link to="/register">Daftar sekarang</Link>
        </div>
      </div>
    </div>
  );
}
