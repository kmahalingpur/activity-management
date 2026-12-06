"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/components/providers/auth-provider";
import { APP_NAME } from "@/lib/constants";

export function AuthGuard({ children }: { children: React.ReactNode }) {
  const { firebaseUser, appUser, loading, configured } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (loading) return;
    if (!configured) return;
    if (!firebaseUser || !appUser) {
      const next = pathname.endsWith("/") ? pathname : `${pathname}/`;
      router.replace(`/login/?next=${encodeURIComponent(next)}`);
    }
  }, [loading, configured, firebaseUser, appUser, router, pathname]);

  if (!configured) {
    return (
      <div className="mx-auto max-w-lg p-6">
        <h1 className="text-xl font-semibold">Firebase not configured</h1>
        <p className="mt-2 text-sm text-slate-600">
          Add the <code>NEXT_PUBLIC_FIREBASE_*</code> values to{" "}
          <code>.env.local</code> (see README), then restart the dev server.
        </p>
      </div>
    );
  }

  if (loading || !firebaseUser || !appUser) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-3 bg-[var(--background)] p-6">
        <p
          className="text-3xl font-semibold tracking-tight text-[var(--accent)]"
          style={{ fontFamily: "var(--font-display), serif" }}
        >
          {APP_NAME}
        </p>
        <p className="text-sm text-[var(--muted)]">Loading…</p>
      </div>
    );
  }

  return <>{children}</>;
}
