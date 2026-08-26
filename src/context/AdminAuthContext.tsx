import { createContext, useContext, useState, ReactNode } from "react";
import { api } from "../lib/api";

interface AdminAuthState {
  isAdmin: boolean;
  login: (username: string, password: string, code?: string) => Promise<{ ok?: boolean; requires2fa?: boolean }>;
  logout: () => Promise<void>;
}

const AdminAuthContext = createContext<AdminAuthState | null>(null);

export function AdminAuthProvider({ children }: { children: ReactNode }) {
  // We don't have a lightweight "am I admin" probe endpoint, so we track
  // this in memory + localStorage flag; every admin API call still
  // re-validates the HttpOnly cookie (and its session version) server-side
  // regardless of this flag.
  const [isAdmin, setIsAdmin] = useState<boolean>(() => localStorage.getItem("isAdminUI") === "1");

  async function login(username: string, password: string, code?: string) {
    const res = await api.post<{ ok?: boolean; requires2fa?: boolean }>("/admin/login", { username, password, code });
    if (res.ok) {
      localStorage.setItem("isAdminUI", "1");
      setIsAdmin(true);
    }
    return res;
  }

  async function logout() {
    await api.post("/admin/logout");
    localStorage.removeItem("isAdminUI");
    setIsAdmin(false);
  }

  return <AdminAuthContext.Provider value={{ isAdmin, login, logout }}>{children}</AdminAuthContext.Provider>;
}

export function useAdminAuth() {
  const ctx = useContext(AdminAuthContext);
  if (!ctx) throw new Error("useAdminAuth must be used inside AdminAuthProvider");
  return ctx;
}
