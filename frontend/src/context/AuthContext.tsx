import { authAPI } from '@/services/api';
import React, { createContext, ReactNode, useContext, useEffect, useState } from 'react';

interface User {
  id: string;
  name: string;
  email: string;
  role?: 'trader' | 'investor';
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  signup: (data: SignupData) => Promise<{ success: boolean; error?: string }>;
  logout: () => void;
}

interface SignupData {
  name: string;
  email: string;
  password: string;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

interface AuthProviderProps {
  children: ReactNode;
}

// Mock user data for demo
const DEMO_USERS: Record<string, { password: string; user: User }> = {
  'demo@quantfusion.ai': {
    password: 'demo123',
    user: {
      id: '1',
      name: 'Demo Trader',
      email: 'demo@quantfusion.ai',
    },
  },
};

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const storedToken = localStorage.getItem('authToken');
    const storedUser = localStorage.getItem('user');
    if (storedToken && storedUser) {
      try {
        setToken(storedToken);
        setUser(JSON.parse(storedUser));
      } catch {
        localStorage.removeItem('authToken');
        localStorage.removeItem('user');
      }
    }
    setIsLoading(false);
  }, []);

  const login = async (email: string, password: string): Promise<{ success: boolean; error?: string }> => {
    setIsLoading(true);
    try {
      const res = await authAPI.login(email, password);
      const { user: apiUser, token: apiToken } = res.data;
      setUser(apiUser);
      setToken(apiToken);
      localStorage.setItem('authToken', apiToken);
      localStorage.setItem('user', JSON.stringify(apiUser));
      return { success: true };
    } catch (error: unknown) {
      type ErrorWithResponse = { response?: { data?: { error?: string } } };
      const e = error as ErrorWithResponse;
      const msg = e.response?.data?.error || 'An error occurred during login';
      return { success: false, error: msg };
    } finally {
      setIsLoading(false);
    }
  };

  const signup = async (data: SignupData): Promise<{ success: boolean; error?: string }> => {
    setIsLoading(true);
    try {
      const res = await authAPI.signup(data);
      const { user: apiUser, token: apiToken } = res.data;
      setUser(apiUser);
      setToken(apiToken);
      localStorage.setItem('authToken', apiToken);
      localStorage.setItem('user', JSON.stringify(apiUser));
      return { success: true };
    } catch (error: unknown) {
      type ErrorWithResponse = { response?: { data?: { error?: string } } };
      const e = error as ErrorWithResponse;
      const msg = e.response?.data?.error || 'An error occurred during signup';
      return { success: false, error: msg };
    } finally {
      setIsLoading(false);
    }
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem('authToken');
    localStorage.removeItem('user');
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isLoading,
        isAuthenticated: !!user && !!token,
        login,
        signup,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export default AuthContext;
