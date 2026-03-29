import { createContext, useContext, useState } from 'react';
import type { ReactNode } from 'react';
import type { User } from '../types';

type AuthContextValue = {
  user: User | null;
  setUser: (user: User | null) => void;
  logout: () => void;
};

const AUTH_COOKIE_NAME = 'onlineBankUser';

function loadUserFromCookie(): User | null {
  if (typeof document === 'undefined') return null;
  const matches = document.cookie.match(new RegExp('(?:^|; )' + AUTH_COOKIE_NAME + '=([^;]*)'));
  if (!matches) return null;
  try {
    return JSON.parse(decodeURIComponent(matches[1]));
  } catch {
    return null;
  }
}

function saveUserToCookie(user: User | null) {
  if (typeof document === 'undefined') return;
  if (!user) {
    document.cookie = `${AUTH_COOKIE_NAME}=; path=/; max-age=0`;
    return;
  }

  document.cookie = `${AUTH_COOKIE_NAME}=${encodeURIComponent(JSON.stringify(user))}; path=/; max-age=${60 * 60 * 24 * 7}`;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUserState] = useState<User | null>(() => loadUserFromCookie());

  const setUser = (nextUser: User | null) => {
    saveUserToCookie(nextUser);
    setUserState(nextUser);
  };

  const logout = () => {
    saveUserToCookie(null);
    setUserState(null);
  };

  return (
    <AuthContext.Provider value={{ user, setUser, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}
