import React, { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { User, LoginRequest, AuthResponse } from "@workspace/api-client-react";
import { useLogin, useGetMe, getMe, login as apiLogin, getMeQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useLocation } from "wouter";

interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  login: (data: LoginRequest) => Promise<void>;
  logout: () => void;
  setUser: (user: User | null) => void;
  apiConfig: { request: { headers: Record<string, string> } };
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(localStorage.getItem("admin_token"));
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();

  const apiConfig = {
    request: {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    },
  };

  useEffect(() => {
    async function loadUser() {
      if (!token) {
        setIsLoading(false);
        return;
      }
      try {
        const userData = await getMe(apiConfig.request);
        if (userData.role !== 'admin') {
          throw new Error("Unauthorized: Admin access required");
        }
        setUser(userData);
      } catch (error) {
        console.error("Failed to load user session", error);
        setToken(null);
        localStorage.removeItem("admin_token");
      } finally {
        setIsLoading(false);
      }
    }
    loadUser();
  }, [token]);

  const login = async (data: LoginRequest) => {
    const res = await apiLogin(data);
    if (res.user.role !== 'admin') {
      throw new Error("Unauthorized: Admin access required");
    }
    localStorage.setItem("admin_token", res.token);
    setToken(res.token);
    setUser(res.user);
    setLocation("/");
  };

  const logout = () => {
    localStorage.removeItem("admin_token");
    setToken(null);
    setUser(null);
    queryClient.clear();
    setLocation("/login");
  };

  return (
    <AuthContext.Provider value={{ user, token, isLoading, login, logout, setUser, apiConfig }}>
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
