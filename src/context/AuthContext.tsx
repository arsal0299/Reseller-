import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { api } from "../lib/api";

interface Customer {
  id: string;
  email: string;
  display_name: string | null;
  wallet_balance: number;
}

interface AuthState {
  customer: Customer | null;
  loading: boolean;
  refresh: () => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, display_name?: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [loading, setLoading] = useState(true);

  async function refresh() {
    try {
      const me = await api.get<Customer>("/customer/me");
      setCustomer(me);
    } catch {
      setCustomer(null);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    refresh();
  }, []);

  async function login(email: string, password: string) {
    await api.post("/customer/login", { email, password });
    await refresh();
  }

  async function register(email: string, password: string, display_name?: string) {
    await api.post("/customer/register", { email, password, display_name });
    await refresh();
  }

  async function logout() {
    await api.post("/customer/logout");
    setCustomer(null);
  }

  return (
    <AuthContext.Provider value={{ customer, loading, refresh, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
