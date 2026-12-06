"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { User } from "firebase/auth";
import {
  fetchAppUser,
  isFirebaseConfigured,
  loginWithEmail,
  logout as firebaseLogout,
  resetPassword,
  subscribeToAuth,
} from "@/lib/firebase/auth";
import type { AppUser } from "@/types";

type AuthContextValue = {
  firebaseUser: User | null;
  appUser: AppUser | null;
  loading: boolean;
  configured: boolean;
  isAdmin: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  forgotPassword: (email: string) => Promise<void>;
  refreshProfile: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const configured = isFirebaseConfigured();
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [appUser, setAppUser] = useState<AppUser | null>(null);
  const [loading, setLoading] = useState(true);

  const loadProfile = useCallback(async (user: User | null) => {
    if (!user) {
      setAppUser(null);
      return;
    }
    const profile = await fetchAppUser(user.uid);
    setAppUser(profile);
  }, []);

  useEffect(() => {
    if (!configured) {
      setLoading(false);
      return;
    }
    const unsub = subscribeToAuth(async (user) => {
      setFirebaseUser(user);
      try {
        await loadProfile(user);
      } finally {
        setLoading(false);
      }
    });
    return () => unsub();
  }, [configured, loadProfile]);

  const value = useMemo<AuthContextValue>(
    () => ({
      firebaseUser,
      appUser,
      loading,
      configured,
      isAdmin: appUser?.role === "admin",
      login: async (email, password) => {
        const cred = await loginWithEmail(email, password);
        const profile = await fetchAppUser(cred.user.uid);
        if (!profile || !profile.active) {
          await firebaseLogout();
          throw new Error("Your account is inactive or not provisioned.");
        }
        setFirebaseUser(cred.user);
        setAppUser(profile);
      },
      logout: async () => {
        await firebaseLogout();
        setFirebaseUser(null);
        setAppUser(null);
      },
      forgotPassword: resetPassword,
      refreshProfile: async () => {
        if (firebaseUser) await loadProfile(firebaseUser);
      },
    }),
    [firebaseUser, appUser, loading, configured, loadProfile]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
