"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";

export interface ClientUser {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  address: string | null;
  role: "CUSTOMER" | "ADMIN";
  status: "ACTIVE" | "LOCKED";
}

interface AuthContextValue {
  user: ClientUser | null;
  cartCount: number;
  loading: boolean;
  refreshAuth: () => Promise<void>;
  setCartCount: (count: number) => void;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  cartCount: 0,
  loading: true,
  refreshAuth: async () => {},
  setCartCount: () => {},
  logout: async () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<ClientUser | null>(null);
  const [cartCount, setCartCount] = useState(0);
  const [loading, setLoading] = useState(true);

  const refreshAuth = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (!res.ok) {
        setUser(null);
        setCartCount(0);
      } else {
        const data = await res.json();
        setUser(data.user ?? null);
        setCartCount(typeof data.cartCount === "number" ? data.cartCount : 0);
      }
    } catch {
      setUser(null);
      setCartCount(0);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshAuth();
  }, [refreshAuth]);

  const logout = useCallback(async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    setCartCount(0);
  }, []);

  return (
    <AuthContext.Provider
      value={{ user, cartCount, loading, refreshAuth, setCartCount, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
