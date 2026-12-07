"use client";

import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { navigateAuth } from "@/lib/auth/web";
import { ApiError, apiFetch } from "@/lib/api/client";
import type { User } from "@/lib/types/user";
import { AuthScreen } from "@/components/auth/auth-screen";

interface AuthContextType {
  user: User | null;
  authenticated: boolean;
  loading: boolean;
  refreshUser: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(
  undefined,
);

export function AuthProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const revision = useRef(0);

  async function refreshUser() {
    const current = revision.current;
    const currentUser = await apiFetch<User>("/users/me");
    if (revision.current === current) setUser(currentUser);
  }

  useEffect(() => {
    let mounted = true;
    const channel = typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel('kronos-session');

    function end() {
      revision.current++;
      setUser(null);
      setError(null);
      setLoading(false);
    }

    async function initialize() {
      const current = ++revision.current;
      try {
        const user = await apiFetch<User>("/users/me");
        if (mounted && current === revision.current) {
          setUser(user);
          setError(null);
        }
      } catch (error) {
        if (mounted && current === revision.current && !(error instanceof ApiError && error.status === 401)) {
          setError("Não foi possível acessar sua sessão. Tente novamente.");
        }
      } finally {
        if (mounted && current === revision.current) setLoading(false);
      }
    }

    window.addEventListener('kronos-session-ended', end);
    window.addEventListener('focus', initialize);
    if (channel) channel.onmessage = end;
    void initialize();
    return () => {
      mounted = false;
      window.removeEventListener('kronos-session-ended', end);
      window.removeEventListener('focus', initialize);
      channel?.close();
    };
  }, []);

  async function logout() {
    try { await navigateAuth('logout'); }
    catch { setError('Não foi possível encerrar a sessão. Tente novamente.'); }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-background gap-4">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-primary border-t-transparent" />
        <p className="text-muted-foreground">
          Carregando Kronos...
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-background gap-4">
        <p className="text-sm text-muted-foreground">{error}</p>

        <button
          className="rounded-lg bg-primary px-4 py-2 text-primary-foreground"
          onClick={() => window.location.reload()}
        >
          Tentar novamente
        </button>
      </div>
    );
  }

  if (!user) {
    const failed = typeof window !== "undefined" && new URLSearchParams(window.location.search).get("auth") === "failed";
    return <AuthScreen initialError={failed ? "Não foi possível concluir a autenticação. Tente novamente." : ""} />;
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        authenticated: true,
        loading,
        refreshUser,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      "useAuth must be used within AuthProvider",
    );
  }

  return context;
}
