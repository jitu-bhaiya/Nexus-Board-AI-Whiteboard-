/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { createContext, useContext, useState, useEffect } from 'react';
import { User } from '../types/index';
import { api, getStoredToken, removeStoredToken } from '../services/api';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, pass: string) => Promise<void>;
  signup: (email: string, pass: string, name: string) => Promise<void>;
  logout: () => void;
  demoLogin: (role?: 'alex' | 'sara') => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    async function loadUser() {
      const token = getStoredToken();
      if (!token) {
        setLoading(false);
        return;
      }
      try {
        const { user } = await api.getCurrentUser();
        setUser(user);
      } catch (e) {
        console.warn('Failed to load user profile from token:', e);
        removeStoredToken();
      } finally {
        setLoading(false);
      }
    }
    loadUser();
  }, []);

  const login = async (email: string, pass: string) => {
    const res = await api.login(email, pass);
    setUser(res.user);
  };

  const signup = async (email: string, pass: string, name: string) => {
    const res = await api.signup(email, pass, name);
    setUser(res.user);
  };

  const logout = () => {
    removeStoredToken();
    setUser(null);
  };

  const demoLogin = async (role: 'alex' | 'sara' = 'alex') => {
    const email = role === 'alex' ? 'alex@nexusboard.ai' : 'sara@nexusboard.ai';
    await login(email, 'demo1234');
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, signup, logout, demoLogin }}>
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
