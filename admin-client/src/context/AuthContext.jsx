import { createContext, useContext, useState, useEffect } from 'react';
import axios from 'axios';

const AuthContext = createContext(null);

const API_BASE = '/api';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('ecola_token'));
  const [loading, setLoading] = useState(true);

  // Ketika token berubah, set header default Axios
  useEffect(() => {
    if (token) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      localStorage.setItem('ecola_token', token);
    } else {
      delete axios.defaults.headers.common['Authorization'];
      localStorage.removeItem('ecola_token');
    }
  }, [token]);

  // Ambil data user saat pertama kali load jika ada token
  useEffect(() => {
    async function fetchUser() {
      if (!token) {
        setLoading(false);
        return;
      }
      try {
        const res = await axios.get(`${API_BASE}/user/me`);
        setUser(res.data.user);
      } catch (err) {
        // Token invalid / expired
        console.error('Auth fetch failed:', err);
        setToken(null);
        setUser(null);
      } finally {
        setLoading(false);
      }
    }
    fetchUser();
  }, [token]);

  async function login(email, password, role) {
    const res = await axios.post(`${API_BASE}/auth/login`, { email, password, role });
    setToken(res.data.token);
    setUser(res.data.user);
    return res.data;
  }

  async function googleLogin(googleToken) {
    const res = await axios.post(`${API_BASE}/auth/google`, { token: googleToken });
    if (!res.data.isNewUser) {
      setToken(res.data.token);
      setUser(res.data.user);
    }
    return res.data;
  }

  async function register(formData) {
    const res = await axios.post(`${API_BASE}/auth/register`, formData);
    return res.data;
  }

  async function registerPengumpul(formData) {
    const res = await axios.post(`${API_BASE}/auth/register-pengumpul`, formData);
    return res.data;
  }

  function logout() {
    setToken(null);
    setUser(null);
  }

  const value = {
    user,
    token,
    loading,
    login,
    googleLogin,
    register,
    registerPengumpul,
    logout,
    isAuthenticated: !!user,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
