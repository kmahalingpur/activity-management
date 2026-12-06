"use client";

import { LoginScreen } from "@/components/auth/login-screen";

/** Capacitor loads index.html — show login here (no redirect hop / flicker). */
export default function HomePage() {
  return <LoginScreen />;
}
