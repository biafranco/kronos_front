"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

import {
  getKeycloak,
  initializeKeycloak,
} from "@/lib/auth/keycloak";

import { apiFetch } from "@/lib/api/client";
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
  const [authenticated, setAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function refreshUser() {
    const currentUser = await apiFetch<User>("/users/me");
    setUser(currentUser);
  }

  useEffect(() => {
    let active = true;
    let redirectingToLogin = false;

    const keycloak = getKeycloak();
    const loginAgain = () => {
      if (!active || redirectingToLogin) return;
      redirectingToLogin = true;
      void keycloak.login({ redirectUri: window.location.href });
    };
    keycloak.onAuthLogout = () => {
      if (active) {
        setAuthenticated(false);
        setUser(null);
      }
    };
    keycloak.onAuthRefreshError = loginAgain;
    keycloak.onTokenExpired = () => {
      void keycloak.updateToken(30).catch(loginAgain);
    };

    async function initialize() {
      try {
        const authenticated = await initializeKeycloak();

        if (!active) return;

        setAuthenticated(authenticated);

        if (authenticated) {
          const currentUser = await apiFetch<User>("/users/me");

          if (active) {
            setUser(currentUser);
          }
        }
      } catch {
        if (active) {
          setError("Não foi possível autenticar o usuário.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void initialize();

    return () => {
      active = false;
      keycloak.onAuthLogout = undefined;
      keycloak.onAuthRefreshError = undefined;
      keycloak.onTokenExpired = undefined;
    };
  }, []);

  async function logout() {
    await getKeycloak().logout({
      redirectUri: window.location.origin,
    });
  }

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-background gap-4">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-primary border-t-transparent" />
        <p className="text-muted-foreground">
          Carregando EntreTempo...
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

  if (!authenticated || !user) return <AuthScreen />;

  return (
    <AuthContext.Provider
      value={{
        user,
        authenticated,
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
