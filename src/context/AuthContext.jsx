import React, { createContext, useState, useContext, useEffect } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import toast from 'react-hot-toast';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from '../firebase';
import api from '../utils/api';

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

const clampString = (value, maxLen, fallback = '') => {
  const normalized = (value || fallback).toString().trim();
  return normalized.slice(0, maxLen);
};

async function syncUserProfile(firebaseUser, preferredRole = 'user') {
  const uid = firebaseUser.uid;
  const userRef = doc(db, 'users', uid);
  const privateRef = doc(db, 'users', uid, 'private', 'info');

  let userData = null;
  let privateData = null;

  try {
    const snap = await getDoc(userRef);
    if (snap.exists()) {
      userData = snap.data();
    } else {
      const safeRole = preferredRole === 'professional' ? 'professional' : 'user';
      const payload = {
        userId: uid,
        name: clampString(firebaseUser.displayName || firebaseUser.email?.split('@')[0], 120, 'MyCarePe User'),
        role: safeRole,
        walletBalance: 0,
        ...(firebaseUser.photoURL ? { photoURL: clampString(firebaseUser.photoURL, 500) } : {}),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      await setDoc(userRef, payload);
      userData = { ...payload, createdAt: new Date(), updatedAt: new Date() };
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}`);
  }

  try {
    const pSnap = await getDoc(privateRef);
    if (pSnap.exists()) {
      privateData = pSnap.data();
    } else if (firebaseUser.email) {
      const privatePayload = {
        userId: uid,
        email: clampString(firebaseUser.email, 200),
        updatedAt: serverTimestamp(),
      };
      await setDoc(privateRef, privatePayload);
      privateData = { ...privatePayload, updatedAt: new Date() };
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}/private/info`);
  }

  return {
    _id: uid,
    uid,
    name: userData?.name || firebaseUser.displayName || 'MyCarePe User',
    role: userData?.role || 'user',
    email: privateData?.email || firebaseUser.email || '',
    phone: privateData?.phone || '',
    photoURL: userData?.photoURL || firebaseUser.photoURL || '',
    wallet: {
      balance: Number(userData?.walletBalance ?? 0),
    },
    earnings: {
      total: 0,
      available: 0,
      pending: 0,
    },
  };
}

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authReady, setAuthReady] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        try {
          const pendingRole = localStorage.getItem('mcpe-pending-role') || 'user';
          const profile = await syncUserProfile(firebaseUser, pendingRole);
          setUser(profile);
          localStorage.setItem('user', JSON.stringify(profile));
        } catch (error) {
          console.error('Failed to load Firebase profile:', error);
          setUser(null);
        } finally {
          localStorage.removeItem('mcpe-pending-role');
          setLoading(false);
          setAuthReady(true);
        }
      } else {
        setUser(null);
        localStorage.removeItem('user');
        localStorage.removeItem('token');
        setLoading(false);
        setAuthReady(true);
      }
    });

    return () => unsubscribe();
  }, []);

  const loginWithGoogle = async (role = 'user') => {
    const normalizedRole = role === 'professional' ? 'professional' : 'user';
    localStorage.setItem('mcpe-pending-role', normalizedRole);
    try {
      const credential = await signInWithPopup(auth, googleProvider);
      const profile = await syncUserProfile(credential.user, normalizedRole);
      setUser(profile);
      localStorage.setItem('user', JSON.stringify(profile));
      toast.success(`Welcome, ${profile.name}!`);
      return { success: true, user: profile };
    } catch (error) {
      localStorage.removeItem('mcpe-pending-role');
      const message =
        error?.code === 'auth/popup-closed-by-user'
          ? 'Sign-in popup was closed'
          : error?.message || 'Google sign-in failed';
      toast.error(message);
      return { success: false, error: message };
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
    } catch {
      const message = 'Email/password server is offline. Please use Continue with Google.';
      toast.error(message);
      return { success: false, error: message };
    }
  };

  const register = async (userData, role) => {
    try {
      const normalizedRole = role === 'professional' ? 'professional' : 'user';
      const endpoint =
        normalizedRole === 'professional'
          ? '/auth/register/professional'
          : '/auth/register/user';
      const { data } = await api.post(endpoint, userData);
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      setUser(data.user);
      toast.success(data.message || 'Registration successful!');
      return { success: true, user: data.user };
    } catch {
      const message = 'Email OTP server is offline. Please use Continue with Google.';
      toast.error(message);
      return { success: false, error: message };
    }
  };

  const logout = async () => {
    try {
      await signOut(auth);
    } catch (error) {
      console.error('Sign out error:', error);
    }
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
    toast.success('Logged out successfully');
  };

  const updateUser = async (updatedUser) => {
    if (!updatedUser) return;
    setUser(updatedUser);
    localStorage.setItem('user', JSON.stringify(updatedUser));

    const uid = auth.currentUser?.uid;
    if (!uid) return;
    try {
      await updateDoc(doc(db, 'users', uid), {
        name: clampString(updatedUser.name, 120, 'MyCarePe User'),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
    }
  };

  const verifyToken = async () => {
    if (auth.currentUser) {
      const profile = await syncUserProfile(auth.currentUser, user?.role || 'user');
      setUser(profile);
      localStorage.setItem('user', JSON.stringify(profile));
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        authReady,
        login,
        loginWithGoogle,
        register,
        logout,
        updateUser,
        verifyToken,
        isAuthenticated: !!user,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
