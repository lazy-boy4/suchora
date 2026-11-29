"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";

export type UserRole = "owner" | "manager" | "staff" | "customer";

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone?: string | null;
  role: UserRole;
  createdAt: string;
}

interface AuthState {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
}

interface SignupData {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  newsletter?: boolean;
}

interface AuthContextType extends AuthState {
  login: (
    email: string,
    password: string,
    remember?: boolean,
  ) => Promise<{ success: boolean; user?: User; error?: string }>;
  signup: (data: SignupData) => Promise<{ success: boolean; user?: User; error?: string }>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  hasRole: (roles: UserRole[]) => boolean;
  isAdmin: () => boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

async function parseApiJson<T>(res: Response): Promise<{
  success?: boolean;
  data?: T;
  error?: { message?: string };
}> {
  try {
    return (await res.json()) as {
      success?: boolean;
      data?: T;
      error?: { message?: string };
    };
  } catch {
    return {};
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<AuthState>({
    user: null,
    isLoading: true,
    isAuthenticated: false,
  });

  const refreshUser = useCallback(async () => {
    try {
      let res = await fetch("/api/auth/me", { credentials: "include" });
      if (res.status === 401) {
        const refreshed = await fetch("/api/auth/refresh", {
          method: "POST",
          credentials: "include",
        });
        if (refreshed.ok) {
          res = refreshed;
        }
      }

      if (!res.ok) {
        setState({ user: null, isAuthenticated: false, isLoading: false });
        return;
      }

      const payload = await parseApiJson<{ user?: User }>(res);
      const user = payload.data?.user ?? null;
      setState({
        user,
        isAuthenticated: Boolean(user),
        isLoading: false,
      });
    } catch {
      setState({ user: null, isAuthenticated: false, isLoading: false });
    }
  }, []);

  useEffect(() => {
    void refreshUser();
  }, [refreshUser]);

  const login = useCallback(
    async (
      email: string,
      password: string,
      remember = false,
    ): Promise<{ success: boolean; user?: User; error?: string }> => {
      setState((prev) => ({ ...prev, isLoading: true }));

      try {
        const res = await fetch("/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ email, password, remember }),
        });

        const payload = await parseApiJson<{ user?: User }>(res);
        if (!res.ok || !payload.success || !payload.data?.user) {
          setState((prev) => ({ ...prev, isLoading: false }));
          return {
            success: false,
            error: payload.error?.message || "Invalid email or password.",
          };
        }

        const user = payload.data.user;
        setState({ user, isAuthenticated: true, isLoading: false });
        return { success: true, user };
      } catch {
        setState((prev) => ({ ...prev, isLoading: false }));
        return { success: false, error: "An error occurred. Please try again." };
      }
    },
    [],
  );

  const signup = useCallback(
    async (data: SignupData): Promise<{ success: boolean; user?: User; error?: string }> => {
      setState((prev) => ({ ...prev, isLoading: true }));

      try {
        const res = await fetch("/api/auth/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify(data),
        });

        const payload = await parseApiJson<{ user?: User }>(res);
        if (!res.ok || !payload.success || !payload.data?.user) {
          setState((prev) => ({ ...prev, isLoading: false }));
          return {
            success: false,
            error: payload.error?.message || "Could not create account.",
          };
        }

        const user = payload.data.user;
        setState({ user, isAuthenticated: true, isLoading: false });
        return { success: true, user };
      } catch {
        setState((prev) => ({ ...prev, isLoading: false }));
        return { success: false, error: "An error occurred. Please try again." };
      }
    },
    [],
  );

  const logout = useCallback(async () => {
    setState((prev) => ({ ...prev, isLoading: true }));

    try {
      await fetch("/api/auth/logout", {
        method: "POST",
        credentials: "include",
      });
    } finally {
      setState({ user: null, isAuthenticated: false, isLoading: false });
    }
  }, []);

  /** UI display helper only — server routes enforce authorization authoritatively. */
  const hasRole = useCallback(
    (roles: UserRole[]): boolean => {
      if (!state.user) return false;
      return roles.includes(state.user.role);
    },
    [state.user],
  );

  const isAdmin = useCallback((): boolean => {
    return hasRole(["owner", "manager", "staff"]);
  }, [hasRole]);

  const value: AuthContextType = {
    ...state,
    login,
    signup,
    logout,
    refreshUser,
    hasRole,
    isAdmin,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
