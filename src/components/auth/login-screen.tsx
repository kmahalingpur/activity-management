"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff } from "lucide-react";
import { toast } from "sonner";
import { loginSchema, type LoginFormValues } from "@/schemas";
import { APP_NAME } from "@/lib/constants";
import { useAuth } from "@/components/providers/auth-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

function normalizePath(path: string) {
  if (path.includes("?")) {
    const [p, q] = path.split("?");
    return `${p.endsWith("/") ? p : `${p}/`}?${q}`;
  }
  return path.endsWith("/") ? path : `${path}/`;
}

function BootSplash() {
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

function LoginForm() {
  const { login, forgotPassword, configured, loading, firebaseUser, appUser } =
    useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [showPassword, setShowPassword] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState("");
  const [resetting, setResetting] = useState(false);

  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  useEffect(() => {
    if (loading) return;
    if (firebaseUser && appUser) {
      const next = normalizePath(searchParams.get("next") || "/dashboard/");
      router.replace(next);
    }
  }, [loading, firebaseUser, appUser, router, searchParams]);

  async function onSubmit(values: LoginFormValues) {
    try {
      await login(values.email, values.password);
      const next = normalizePath(searchParams.get("next") || "/dashboard/");
      router.replace(next);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Unable to sign in. Try again.";
      toast.error(message);
    }
  }

  async function handleReset() {
    if (!resetEmail) {
      toast.error("Enter your email");
      return;
    }
    setResetting(true);
    try {
      await forgotPassword(resetEmail);
      toast.success("Password reset email sent");
      setForgotOpen(false);
    } catch {
      toast.error("Could not send reset email");
    } finally {
      setResetting(false);
    }
  }

  if (!configured) {
    return (
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Firebase not configured</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-slate-600">
          Add <code>NEXT_PUBLIC_FIREBASE_*</code> keys to{" "}
          <code>.env.local</code>, then restart the server.
        </CardContent>
      </Card>
    );
  }

  if (loading || (firebaseUser && appUser)) {
    return <BootSplash />;
  }

  return (
    <>
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-2">
          <p
            className="text-3xl font-semibold tracking-tight text-[var(--accent)]"
            style={{ fontFamily: "var(--font-display), serif" }}
          >
            {APP_NAME}
          </p>
          <CardTitle className="text-xl">Welcome back</CardTitle>
          <p className="text-sm text-[var(--muted)]">
            Sign in to manage activities, agents, and payments.
          </p>
        </CardHeader>
        <CardContent>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                {...form.register("email")}
              />
              {form.formState.errors.email && (
                <p className="text-xs text-red-600">
                  {form.formState.errors.email.message}
                </p>
              )}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  className="pr-11"
                  {...form.register("password")}
                />
                <button
                  type="button"
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-2 text-slate-500 hover:bg-slate-100"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              {form.formState.errors.password && (
                <p className="text-xs text-red-600">
                  {form.formState.errors.password.message}
                </p>
              )}
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                className="text-sm font-medium text-[var(--accent)] hover:underline"
                onClick={() => {
                  setResetEmail(form.getValues("email"));
                  setForgotOpen(true);
                }}
              >
                Forgot password?
              </button>
            </div>
            <Button
              type="submit"
              className="w-full"
              disabled={form.formState.isSubmitting}
            >
              {form.formState.isSubmitting ? "Signing in…" : "Sign in"}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Dialog open={forgotOpen} onOpenChange={setForgotOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reset password</DialogTitle>
            <DialogDescription>
              We&apos;ll email you a link to reset your password.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="resetEmail">Email</Label>
              <Input
                id="resetEmail"
                type="email"
                value={resetEmail}
                onChange={(e) => setResetEmail(e.target.value)}
              />
            </div>
            <Button
              className="w-full"
              onClick={() => void handleReset()}
              disabled={resetting}
            >
              {resetting ? "Sending…" : "Send reset link"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

export function LoginScreen() {
  return (
    <div className="relative flex min-h-dvh items-center justify-center overflow-hidden bg-[var(--background)] p-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))]">
      <div className="pointer-events-none absolute -left-20 top-10 h-64 w-64 rounded-full bg-teal-300/30 blur-3xl" />
      <div className="pointer-events-none absolute -right-16 bottom-10 h-72 w-72 rounded-full bg-cyan-200/40 blur-3xl" />
      <Suspense fallback={<BootSplash />}>
        <LoginForm />
      </Suspense>
    </div>
  );
}
