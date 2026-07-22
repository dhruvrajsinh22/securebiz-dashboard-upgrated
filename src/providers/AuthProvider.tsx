'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import type { User, AuthState, LoginCredentials, RegisterData } from '@/types/auth';

interface AuthContextValue extends AuthState {
  login: (credentials: LoginCredentials) => Promise<{ success: boolean; error?: string }>;
  register: (data: RegisterData) => Promise<{ success: boolean; error?: string }>;
  logout: () => void;
  forgotPassword: (email: string) => Promise<{ success: boolean; error?: string }>;
  updateUser: (updates: Partial<User>) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AuthState>({
    user: null,
    isAuthenticated: false,
    isLoading: true,
    token: null,
  });

  useEffect(() => {
    // Restore session from backend cookie
    const checkSession = async () => {
      try {
        const res = await fetch('/api/auth/me');
        const data = await res.json();
        if (data.success && data.user) {
          setState({
            user: data.user,
            isAuthenticated: true,
            isLoading: false,
            token: data.token,
          });
          return;
        }
      } catch {
        // ignore
      }
      setState(s => ({ ...s, isLoading: false }));
    };
    checkSession();
  }, []);

  const login = useCallback(async (credentials: LoginCredentials) => {
    if (!credentials.email || !credentials.password) {
      return { success: false, error: 'Email and password are required.' };
    }

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: credentials.email,
          password: credentials.password,
        }),
      });

      const data = await res.json();

      if (!data.success) {
        return { success: false, error: data.error || 'Login failed.' };
      }

      setState({ user: data.user, isAuthenticated: true, isLoading: false, token: data.token });
      return { success: true };
    } catch (error: any) {
      return { success: false, error: 'Network error. Please try again.' };
    }
  }, []);

  const register = useCallback(async (data: RegisterData) => {
    if (data.password !== data.confirmPassword) {
      return { success: false, error: 'Passwords do not match.' };
    }

    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: data.name,
          email: data.email,
          password: data.password,
          company: data.company,
        }),
      });

      const result = await res.json();

      if (!result.success) {
        return { success: false, error: result.error || 'Registration failed.' };
      }

      setState({ user: result.user, isAuthenticated: true, isLoading: false, token: result.token });
      return { success: true };
    } catch (error: any) {
      return { success: false, error: 'Network error. Please try again.' };
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } catch {
      // ignore
    }
    setState({ user: null, isAuthenticated: false, isLoading: false, token: null });
  }, []);

  const forgotPassword = useCallback(async (email: string) => {
    if (!email) return { success: false, error: 'Email is required.' };
    // In a real app, send a reset email via the backend
    return { success: true };
  }, []);

  const updateUser = useCallback((updates: Partial<User>) => {
    setState(s => {
      if (!s.user) return s;
      const updated = { ...s.user, ...updates };
      return { ...s, user: updated };
    });
  }, []);

  return (
    <AuthContext.Provider value={{ ...state, login, register, logout, forgotPassword, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
