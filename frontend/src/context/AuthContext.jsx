import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('ss_pharma_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(true);
  const [cartCount, setCartCount] = useState(0);
  const [unreadNotifications, setUnreadNotifications] = useState(0);

  const refreshMe = useCallback(async () => {
    const token = localStorage.getItem('ss_pharma_token');
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const { data } = await api.get('/auth/me');
      setUser(data.user);
      setCartCount(data.cart_count || 0);
      setUnreadNotifications(data.unread_notifications || 0);
      localStorage.setItem('ss_pharma_user', JSON.stringify(data.user));
    } catch {
      localStorage.removeItem('ss_pharma_token');
      localStorage.removeItem('ss_pharma_user');
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshMe();
  }, [refreshMe]);

  const login = async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password });
    localStorage.setItem('ss_pharma_token', data.token);
    localStorage.setItem('ss_pharma_user', JSON.stringify(data.user));
    setUser(data.user);
    await refreshMe();
    return data.user;
  };

  const register = async (payload) => {
    const { data } = await api.post('/auth/register', payload);
    if (data.token) {
      localStorage.setItem('ss_pharma_token', data.token);
      localStorage.setItem('ss_pharma_user', JSON.stringify(data.user));
      setUser(data.user);
      await refreshMe();
    }
    return data;
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // Ignore logout API error
    }
    localStorage.removeItem('ss_pharma_token');
    localStorage.removeItem('ss_pharma_user');
    setUser(null);
    setCartCount(0);
    setUnreadNotifications(0);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        cartCount,
        setCartCount,
        unreadNotifications,
        setUnreadNotifications,
        refreshMe,
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
