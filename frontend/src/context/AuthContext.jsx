import {
  createContext,
  useContext,
  useEffect,
  useState,
} from 'react';

import { authAPI } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);

  const [loading, setLoading] = useState(true);

  const logout = () => {
    localStorage.removeItem('seatlock_token');

    setUser(null);
  };

  // Restore authentication on page refresh
  useEffect(() => {
    let active = true;

    const restoreSession = async () => {
      const token =
        localStorage.getItem('seatlock_token');

      if (!token) {
        if (active) setLoading(false);
        return;
      }

      try {
        const response = await authAPI.me();

        if (active) {
          setUser(
            response.data.data.user ||
            response.data.data
          );
        }
      } catch (error) {
        if (active) {
          if (error.response?.status === 401) {
            localStorage.removeItem('seatlock_token');
          }

          setUser(null);
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    restoreSession();

    window.addEventListener(
      'seatlock:unauthorized',
      logout
    );

    return () => {
      active = false;

      window.removeEventListener(
        'seatlock:unauthorized',
        logout
      );
    };
  }, []);

  const login = async (credentials) => {
    const response = await authAPI.login(credentials);

    const { token, user } = response.data.data;

    localStorage.setItem('seatlock_token', token);

    setUser(user);

    return user;
  };

  const register = async (details) => {
    const response = await authAPI.register(details);

    const { token, user } = response.data.data;

    localStorage.setItem('seatlock_token', token);

    setUser(user);

    return user;
  };

  const value = {
    user,
    loading,

    isAuthenticated: Boolean(user),

    isAdmin: user?.role === 'admin',

    login,
    register,
    logout,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      'useAuth must be used inside AuthProvider'
    );
  }

  return context;
}