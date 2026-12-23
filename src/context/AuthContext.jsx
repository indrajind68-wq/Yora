import React, { createContext, useState, useContext, useEffect } from 'react';
import api from '../utils/api';
import toast from 'react-hot-toast';

const AuthContext = createContext();

const pick = (source, keys) =>
  keys.reduce((acc, key) => {
    if (Object.prototype.hasOwnProperty.call(source || {}, key)) {
      acc[key] = source[key];
    }
    return acc;
  }, {});

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('token');
    const storedUser = localStorage.getItem('user');

    if (token && storedUser) {
      setUser(JSON.parse(storedUser));
      verifyToken();
    } else {
      setLoading(false);
    }
  }, []);

  const verifyToken = async () => {
    try {
      const { data } = await api.get('/auth/me');
      // Update user state and localStorage with fresh server data
      setUser(data.user);
      localStorage.setItem('user', JSON.stringify(data.user));
    } catch (error) {
      console.error('Token verification failed:', error);
      // Clear stale auth data without showing 'logged out' toast
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  const login = async (email, password, role) => {
    const normalizedRole =
      role === 'professional' ? 'professional' : role === 'user' ? 'user' : '';

    if (!normalizedRole) {
      const message = 'Please select role before login';
      toast.error(message);
      return { success: false, error: message };
    }

    try {
      const { data } = await api.post('/auth/login', { email, password, role: normalizedRole });
      
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      setUser(data.user);
      
      toast.success(data.message || 'Login successful!');
      return { success: true, user: data.user };
    } catch (error) {
      const message = error.response?.data?.message || 'Login failed';
      toast.error(message);
      return { success: false, error: message };
    }
  };

  const register = async (userData, role) => {
    try {
      const normalizedRole = role === 'professional' ? 'professional' : 'user';

      const endpoint = normalizedRole === 'professional' 
        ? '/auth/register/professional' 
        : '/auth/register/user';

      const basePayload = pick(userData, ['name', 'email', 'phone', 'password']);
      const professionalPayload =
        normalizedRole === 'professional'
          ? pick(userData, ['profession', 'specialization', 'experience', 'bio'])
          : {};
      
      const { data } = await api.post(endpoint, { ...basePayload, ...professionalPayload });
      
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      setUser(data.user);
      
      toast.success(data.message || 'Registration successful!');
      return { success: true, user: data.user };
    } catch (error) {
      const message = error.response?.data?.message || 'Registration failed';
      toast.error(message);
      return { success: false, error: message };
    }
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
    toast.success('Logged out successfully');
  };

  const updateUser = (updatedUser) => {
    setUser(updatedUser);
    localStorage.setItem('user', JSON.stringify(updatedUser));
  };

  const value = {
    user,
    loading,
    login,
    register,
    logout,
    updateUser,
    verifyToken,
    isAuthenticated: !!user,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};












