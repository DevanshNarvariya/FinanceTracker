import { createContext, useContext, useEffect, useState } from 'react';
import {
  clearStoredToken,
  fetchCurrentUser,
  getStoredToken,
  loginUser,
  registerUser,
  setStoredToken,
  updateCurrentUser,
} from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(() => Boolean(getStoredToken()));

  useEffect(() => {
    let active = true;
    const token = getStoredToken();
    if (!token) {
      setAuthLoading(false);
      return;
    }

    fetchCurrentUser()
      .then((userData) => {
        if (active) setUser(userData);
      })
      .catch(() => {
        clearStoredToken();
        if (active) setUser(null);
      })
      .finally(() => {
        if (active) setAuthLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    function handleUnauthorized() {
      setUser(null);
    }
    window.addEventListener('ledger:unauthorized', handleUnauthorized);
    return () => {
      window.removeEventListener('ledger:unauthorized', handleUnauthorized);
    };
  }, []);

  async function login(credentials) {
    const { token, user: loggedInUser } = await loginUser(credentials);
    setStoredToken(token);
    setUser(loggedInUser);
    return loggedInUser;
  }

  async function register(payload) {
    const { token, user: newUser } = await registerUser(payload);
    setStoredToken(token);
    setUser(newUser);
    return newUser;
  }

  async function updateProfile(payload) {
    const updated = await updateCurrentUser(payload);
    setUser(updated);
    return updated;
  }

  function logout() {
    clearStoredToken();
    setUser(null);
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
        authLoading,
        login,
        register,
        logout,
        updateProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
