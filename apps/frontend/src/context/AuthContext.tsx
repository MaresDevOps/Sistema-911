import React, { createContext, useContext, useState, useEffect } from 'react';

interface User {
  id: string;
  username: string;
  role: string;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  login: (token: string, user: User) => void;
  logout: () => void;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextType | null>(null);

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('911_token'));
  const [user, setUser] = useState<User | null>(() => {
    try {
      const saved = localStorage.getItem('911_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const login = (newToken: string, newUser: User) => {
    localStorage.setItem('911_token', newToken);
    localStorage.setItem('911_user', JSON.stringify(newUser));
    setToken(newToken);
    setUser(newUser);
  };

  const logout = () => {
    localStorage.removeItem('911_token');
    localStorage.removeItem('911_user');
    setToken(null);
    setUser(null);
  };

  useEffect(() => {
    if (!token) return;
    const controller = new AbortController();
    const validate = async () => {
      try {
        const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:3000'}/api/auth/me`, {
          headers: { Authorization: `Bearer ${token}` }, signal:controller.signal,
        });
        if (response.status === 401) { if (!controller.signal.aborted) logout(); return; }
        if (!response.ok) return;
        const current: User = await response.json();
        if (!controller.signal.aborted) {setUser(current);localStorage.setItem('911_user',JSON.stringify(current));}
      } catch { /* A network interruption does not end the local session. */ }
    };
    void validate();
    const timer = setInterval(() => void validate(),30000);
    return () => {controller.abort();clearInterval(timer);};
  }, [token]);

  return (
    <AuthContext.Provider value={{ user, token, login, logout, isAuthenticated: !!token }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};
