import { QueryClientContext } from '@tanstack/react-query';
import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { setUnauthorizedHandler } from '../api/client.ts';
import { AuthResult, User } from '../types/auth.ts';
import { isJwtExpired } from '../utils/jwt.ts';

export const AUTH_STORAGE_KEY = 'evently_auth';

export interface AuthContextValue {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  isLoading: boolean;
  loginSession: (authResult: AuthResult) => boolean;
  logout: () => void;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

interface StoredSession {
  token: string;
  user: User;
}

function isValidUser(value: unknown): value is User {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const u = value as Record<string, unknown>;
  return (
    typeof u.id === 'string' &&
    u.id.length > 0 &&
    typeof u.name === 'string' &&
    typeof u.email === 'string' &&
    (u.role === 'user' || u.role === 'admin') &&
    typeof u.createdAt === 'string'
  );
}

function isValidAuthResult(value: unknown): value is StoredSession {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const record = value as Record<string, unknown>;
  return (
    typeof record.token === 'string' &&
    record.token.length > 0 &&
    !isJwtExpired(record.token) &&
    isValidUser(record.user)
  );
}

function safeClearStorage(): void {
  try {
    localStorage.removeItem(AUTH_STORAGE_KEY);
  } catch {
    // Ignore storage unavailability (e.g., private browsing restrictions)
  }
}

function safeReadStoredSession(): StoredSession | null {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) {
      return null;
    }

    const parsed: unknown = JSON.parse(raw);
    if (!isValidAuthResult(parsed)) {
      safeClearStorage();
      return null;
    }

    return parsed;
  } catch {
    safeClearStorage();
    return null;
  }
}

function safeWriteStoredSession(session: StoredSession): void {
  try {
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(session));
  } catch {
    // Ignore storage write failures so in-memory auth still functions
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useContext(QueryClientContext);
  const [session, setSession] = useState<StoredSession | null>(() => safeReadStoredSession());
  const isLoading = false;

  const logout = useCallback(() => {
    safeClearStorage();
    setSession(null);
    queryClient?.clear();
  }, [queryClient]);

  const loginSession = useCallback((authResult: AuthResult): boolean => {
    if (!isValidAuthResult(authResult)) {
      return false;
    }
    const nextSession: StoredSession = {
      token: authResult.token,
      user: authResult.user,
    };
    safeWriteStoredSession(nextSession);
    setSession(nextSession);
    return true;
  }, []);

  useEffect(() => {
    return setUnauthorizedHandler(logout);
  }, [logout]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user: session?.user ?? null,
      token: session?.token ?? null,
      isAuthenticated: Boolean(session),
      isAdmin: Boolean(session && session.user.role === 'admin'),
      isLoading,
      loginSession,
      logout,
    }),
    [session, isLoading, loginSession, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
