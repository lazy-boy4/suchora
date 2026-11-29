import React, { createContext, useContext, useState, useEffect, useCallback } from "react";

/**
 * Auth Context - Authentication state management
 *
 * SECURITY NOTES:
 * - Real auth MUST be validated server-side
 * - Never trust client-side role checks for sensitive operations
 * - All admin actions should be re-verified by the backend
 *
 * Backend Integration:
 * - POST /api/auth/login
 * - POST /api/auth/register
 * - POST /api/auth/logout
 * - Store JWT in httpOnly cookies (not localStorage)
 */

export type UserRole = "owner" | "manager" | "staff" | "customer";

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  createdAt: string;
}

interface AuthState {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
}

interface AuthContextType extends AuthState {
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  signup: (data: SignupData) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
  hasRole: (roles: UserRole[]) => boolean;
  isAdmin: () => boolean;
}

interface SignupData {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Session storage key (more secure than localStorage for auth)
const AUTH_SESSION_KEY = "zavira_auth_session";

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<AuthState>({
    user: null,
    isLoading: true,
    isAuthenticated: false,
  });

  // Check for existing session on mount
  useEffect(() => {
    const checkSession = () => {
      try {
        // Using sessionStorage for better security (clears on tab close)
        const stored = sessionStorage.getItem(AUTH_SESSION_KEY);
        if (stored) {
          const parsed = JSON.parse(stored);
          // Validate user structure
          if (parsed && typeof parsed.id === "string" && typeof parsed.email === "string") {
            setState({
              user: parsed,
              isAuthenticated: true,
              isLoading: false,
            });
            return;
          }
        }
      } catch {
        sessionStorage.removeItem(AUTH_SESSION_KEY);
      }
      setState((prev) => ({ ...prev, isLoading: false }));
    };

    checkSession();
  }, []);

  const login = useCallback(async (_email: string, _password: string): Promise<{ success: boolean; error?: string }> => {
    setState((prev) => ({ ...prev, isLoading: true }));

    try {
      // TODO: Connect POST /api/auth/login with credentials: "include"
      setState((prev) => ({ ...prev, isLoading: false }));
      return { success: false, error: "Authentication service is not connected yet." };
    } catch {
      setState((prev) => ({ ...prev, isLoading: false }));
      return { success: false, error: "An error occurred. Please try again." };
    }
  }, []);

  const signup = useCallback(async (_data: SignupData): Promise<{ success: boolean; error?: string }> => {
    setState((prev) => ({ ...prev, isLoading: true }));

    try {
      // TODO: Connect POST /api/auth/register with credentials: "include"
      setState((prev) => ({ ...prev, isLoading: false }));
      return { success: false, error: "Registration service is not connected yet." };
    } catch {
      setState((prev) => ({ ...prev, isLoading: false }));
      return { success: false, error: "An error occurred. Please try again." };
    }
  }, []);

  const logout = useCallback(async () => {
    setState((prev) => ({ ...prev, isLoading: true }));

    try {
      // TODO: Call logout API to invalidate server-side session
      // await fetch('/api/auth/logout', {
      //   method: 'POST',
      //   credentials: 'include',
      // });

      sessionStorage.removeItem(AUTH_SESSION_KEY);
      
      setState({
        user: null,
        isAuthenticated: false,
        isLoading: false,
      });
    } catch (error) {
      // Still clear local state even if API fails
      sessionStorage.removeItem(AUTH_SESSION_KEY);
      setState({
        user: null,
        isAuthenticated: false,
        isLoading: false,
      });
    }
  }, []);

  /**
   * Check if user has one of the specified roles
   * IMPORTANT: This is for UI purposes only - always verify roles server-side
   */
  const hasRole = useCallback((roles: UserRole[]): boolean => {
    if (!state.user) return false;
    return roles.includes(state.user.role);
  }, [state.user]);

  /**
   * Check if user has admin access (owner, manager, or staff)
   * IMPORTANT: This is for UI purposes only - always verify roles server-side
   */
  const isAdmin = useCallback((): boolean => {
    return hasRole(["owner", "manager", "staff"]);
  }, [hasRole]);

  const value: AuthContextType = {
    ...state,
    login,
    signup,
    logout,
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
