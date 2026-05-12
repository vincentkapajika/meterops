import { createContext, useContext, useState, ReactNode } from "react";
import { useLocation } from "wouter";

interface UserProfile {
  id: number;
  name: string;
  email: string;
  phone?: string | null;
  role: string;
}

interface AuthContextType {
  token: string | null;
  user: UserProfile | null;
  setToken: (token: string | null) => void;
  setUser: (user: UserProfile | null) => void;
  isAuthenticated: boolean;
  logout: () => void;
  authOptions: { request?: { headers?: Record<string, string> } };
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function loadFromStorage<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setTokenState] = useState<string | null>(
    () => localStorage.getItem("token")
  );
  const [user, setUserState] = useState<UserProfile | null>(
    () => loadFromStorage<UserProfile>("user_profile")
  );
  const [, setLocation] = useLocation();

  const setToken = (newToken: string | null) => {
    if (newToken) {
      localStorage.setItem("token", newToken);
    } else {
      localStorage.removeItem("token");
    }
    setTokenState(newToken);
  };

  const setUser = (newUser: UserProfile | null) => {
    if (newUser) {
      localStorage.setItem("user_profile", JSON.stringify(newUser));
    } else {
      localStorage.removeItem("user_profile");
    }
    setUserState(newUser);
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    setLocation("/");
  };

  const authOptions = {
    request: {
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    },
  };

  return (
    <AuthContext.Provider value={{ token, user, setToken, setUser, isAuthenticated: !!token, logout, authOptions }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
