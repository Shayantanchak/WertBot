import { useState } from 'react';

export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
}

export interface AuthState {
  user: UserProfile | null;
  token: string | null;
  isAuthenticated: boolean;
  login: (userData: UserProfile, authToken: string) => void;
  logout: () => void;
}

export function useAuthStore(): AuthState;
export function useAuthStore<T>(selector: (state: AuthState) => T): T;
export function useAuthStore<T>(selector?: (state: AuthState) => T): AuthState | T {
  const [user, setUser] = useState<UserProfile | null>(() => {
    try {
      const stored = localStorage.getItem('wertbot_user');
      return stored
        ? (JSON.parse(stored) as UserProfile)
        : { id: 'usr_demo_1', email: 'user@wertbot.io', fullName: 'WertBot User' };
    } catch {
      return { id: 'usr_demo_1', email: 'user@wertbot.io', fullName: 'WertBot User' };
    }
  });

  const [token, setToken] = useState<string | null>(() => {
    return localStorage.getItem('wertbot_token') || 'demo_token';
  });

  const login = (userData: UserProfile, authToken: string) => {
    setUser(userData);
    setToken(authToken);
    localStorage.setItem('wertbot_user', JSON.stringify(userData));
    localStorage.setItem('wertbot_token', authToken);
    sessionStorage.setItem('wertbot_access_token', authToken);
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem('wertbot_user');
    localStorage.removeItem('wertbot_token');
    localStorage.removeItem('wertbot_access_token');
    sessionStorage.removeItem('wertbot_access_token');
  };

  const state: AuthState = {
    user,
    token,
    isAuthenticated: !!token,
    login,
    logout,
  };

  return selector ? selector(state) : state;
}
