import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode
} from 'react';
import { apiClient, registerUnauthorizedHandler, TOKEN_STORAGE_KEY } from '../lib/api';
import { queryClient } from '../lib/queryClient';
import type { AuthResponseData, User } from '../types';

interface LoginCredentials {
  email: string;
  password: string;
}

interface RegisterCredentials {
  name: string;
  email: string;
  password: string;
}

interface AuthContextValue {
  user: User | null;
  token: string | null;
  isHydrating: boolean;
  isAuthenticated: boolean;
  login: (credentials: LoginCredentials) => Promise<User>;
  register: (credentials: RegisterCredentials) => Promise<User>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem(TOKEN_STORAGE_KEY));
  const [user, setUser] = useState<User | null>(null);
  const [isHydrating, setIsHydrating] = useState<boolean>(() =>
    Boolean(localStorage.getItem(TOKEN_STORAGE_KEY))
  );

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    setToken(null);
    setUser(null);
    setIsHydrating(false);
    queryClient.clear();
  }, []);

  useEffect(() => {
    registerUnauthorizedHandler(logout);
  }, [logout]);

  useEffect(() => {
    let active = true;
    const storedToken = localStorage.getItem(TOKEN_STORAGE_KEY);

    if (!storedToken) {
      setIsHydrating(false);
      return;
    }

    apiClient
      .get<{ success: true; data: { user: User } }>('/auth/me')
      .then((res) => {
        if (!active) return;
        setUser(res.data.data.user);
      })
      .catch(() => {
        if (!active) return;
        localStorage.removeItem(TOKEN_STORAGE_KEY);
        setToken(null);
        setUser(null);
      })
      .finally(() => {
        if (active) setIsHydrating(false);
      });

    return () => {
      active = false;
    };
  }, [token]);

  const persistSession = useCallback((data: AuthResponseData): User => {
    localStorage.setItem(TOKEN_STORAGE_KEY, data.token);
    setToken(data.token);
    setUser(data.user);
    setIsHydrating(false);
    return data.user;
  }, []);

  const login = useCallback(
    async (credentials: LoginCredentials): Promise<User> => {
      const res = await apiClient.post<{ success: true; data: AuthResponseData }>(
        '/auth/login',
        credentials
      );
      return persistSession(res.data.data);
    },
    [persistSession]
  );

  const register = useCallback(
    async (credentials: RegisterCredentials): Promise<User> => {
      const res = await apiClient.post<{ success: true; data: AuthResponseData }>(
        '/auth/register',
        credentials
      );
      return persistSession(res.data.data);
    },
    [persistSession]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isHydrating,
        isAuthenticated: Boolean(user && token),
        login,
        register,
        logout
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
