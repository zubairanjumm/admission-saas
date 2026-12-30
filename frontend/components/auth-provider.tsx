"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/api";
import type { Institute, User } from "@/lib/types";

interface AuthContextValue {
  user: User | null;
  institutes: Institute[];
  institute: Institute | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (input: { full_name: string; email: string; password: string; institute_name: string }) => Promise<void>;
  verifyEmail: (email: string, code: string) => Promise<void>;
  logout: () => void;
  selectInstitute: (instituteId: string) => void;
  refresh: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [institutes, setInstitutes] = useState<Institute[]>([]);
  const [institute, setInstitute] = useState<Institute | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  const loadSession = useCallback(async () => {
    const [profile, workspaces] = await Promise.all([
      apiFetch<User>("/auth/me", { institute: false }),
      apiFetch<Institute[]>("/institutes", { institute: false }),
    ]);
    setUser(profile);
    setInstitutes(workspaces);
    const savedId = window.localStorage.getItem("admissionflow_institute");
    const selected = workspaces.find((workspace) => workspace.institute_id === savedId) ?? workspaces[0] ?? null;
    setInstitute(selected);
    if (selected) window.localStorage.setItem("admissionflow_institute", selected.institute_id);
  }, []);

  const refresh = useCallback(async () => {
    try {
      await loadSession();
    } catch {
      window.localStorage.removeItem("admissionflow_institute");
      setUser(null);
      setInstitutes([]);
      setInstitute(null);
    } finally {
      setLoading(false);
    }
  }, [loadSession]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const login = useCallback(async (email: string, password: string) => {
    await apiFetch<{ authenticated: boolean }>("/auth/login", {
      method: "POST",
      auth: false,
      institute: false,
      body: JSON.stringify({ email, password }),
    });
    await loadSession();
  }, [loadSession]);

  const register = useCallback(async (input: { full_name: string; email: string; password: string; institute_name: string }) => {
    await apiFetch<{ authenticated: boolean }>("/auth/register", {
      method: "POST",
      auth: false,
      institute: false,
      body: JSON.stringify(input),
    });
  }, []);

  const verifyEmail = useCallback(async (email: string, code: string) => {
    await apiFetch<{ authenticated: boolean }>("/auth/verify-email", {
      method: "POST", auth: false, institute: false,
      body: JSON.stringify({ email, code }),
    });
    await loadSession();
  }, [loadSession]);

  const logout = useCallback(() => {
    void apiFetch<void>("/auth/logout", {
      method: "POST",
      auth: false,
      institute: false,
    }).catch(() => undefined).finally(() => {
      window.localStorage.removeItem("admissionflow_institute");
      setUser(null);
      setInstitutes([]);
      setInstitute(null);
      router.replace("/login");
    });
  }, [router]);

  const selectInstitute = useCallback((instituteId: string) => {
    const selected = institutes.find((workspace) => workspace.institute_id === instituteId) ?? null;
    setInstitute(selected);
    if (selected) window.localStorage.setItem("admissionflow_institute", selected.institute_id);
  }, [institutes]);

  const value = useMemo(() => ({
    user, institutes, institute, loading, login, register, verifyEmail, logout, selectInstitute, refresh,
  }), [user, institutes, institute, loading, login, register, verifyEmail, logout, selectInstitute, refresh]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
}
