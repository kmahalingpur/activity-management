"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Home,
  ListChecks,
  Plus,
  Wallet,
  MoreHorizontal,
  Users,
  BarChart3,
  Settings,
  LogOut,
} from "lucide-react";
import { APP_NAME } from "@/lib/constants";
import { useAuth } from "@/components/providers/auth-provider";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

const mobileNav = [
  { href: "/dashboard", label: "Home", icon: Home },
  { href: "/activities", label: "Activities", icon: ListChecks },
  { href: "/activities/new", label: "Add", icon: Plus, primary: true },
  { href: "/payments", label: "Payments", icon: Wallet },
  { href: "/more", label: "More", icon: MoreHorizontal },
];

const desktopNav = [
  { href: "/dashboard", label: "Dashboard", icon: Home },
  { href: "/activities", label: "Activities", icon: ListChecks },
  { href: "/agents", label: "Agents", icon: Users },
  { href: "/payments", label: "Payments", icon: Wallet },
  { href: "/reports", label: "Reports", icon: BarChart3 },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { appUser, logout, isAdmin } = useAuth();

  return (
    <div className="min-h-dvh text-[var(--foreground)] lg:flex lg:h-dvh lg:overflow-hidden">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[17rem] p-4 lg:flex lg:flex-col">
        <div className="glass-panel flex h-full flex-col rounded-[1.75rem] p-4">
          <div className="mb-8 px-2 pt-1">
            <p
              className="text-xl font-semibold tracking-tight text-[var(--accent)]"
              style={{ fontFamily: "var(--font-display), serif" }}
            >
              {APP_NAME}
            </p>
            <p className="mt-1 text-xs text-[var(--muted)]">
              {appUser?.name} · {appUser?.role}
            </p>
          </div>
          <nav className="flex flex-1 flex-col gap-1">
            {desktopNav.map((item) => {
              if (item.href === "/settings" && !isAdmin) return null;
              const active = pathname.startsWith(item.href);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-medium transition-all",
                    active
                      ? "bg-[var(--accent-soft)] text-[var(--accent-strong)] shadow-[inset_0_0_0_1px_rgba(15,118,110,0.12)]"
                      : "text-[var(--muted)] hover:bg-white/70 hover:text-[var(--foreground)]"
                  )}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
          <Button
            variant="ghost"
            className="justify-start"
            onClick={() => logout()}
          >
            <LogOut className="h-4 w-4" />
            Sign out
          </Button>
        </div>
      </aside>

      <div className="flex h-dvh min-w-0 flex-1 flex-col overflow-hidden lg:pl-[17rem]">
        <header className="sticky top-0 z-20 shrink-0 px-3 pt-[max(0.75rem,env(safe-area-inset-top))] lg:hidden">
          <div className="glass-panel flex items-center justify-between rounded-2xl px-4 py-3">
            <p
              className="font-semibold tracking-tight text-[var(--accent)]"
              style={{ fontFamily: "var(--font-display), serif" }}
            >
              {APP_NAME}
            </p>
            <div className="rounded-xl bg-[var(--accent-soft)] px-2.5 py-1 text-xs font-medium text-[var(--accent-strong)]">
              {appUser?.name?.split(" ")[0]}
            </div>
          </div>
        </header>

        <main className="mx-auto flex min-h-0 w-full max-w-6xl flex-1 flex-col overflow-hidden px-4 py-4 pb-[7.5rem] lg:px-6 lg:pb-10">
          <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden">{children}</div>
        </main>
      </div>

      <nav className="fixed inset-x-0 bottom-0 z-30 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden">
        <div className="glass-panel mx-auto grid max-w-lg grid-cols-5 gap-1 rounded-[1.6rem] px-2 py-2">
          {mobileNav.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/activities/new"
                ? pathname === "/activities/new"
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                prefetch
                className={cn(
                  "relative flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-2xl px-1 text-[10px] font-semibold tracking-wide transition-all",
                  item.primary
                    ? "text-white"
                    : active
                      ? "text-[var(--accent)]"
                      : "text-[var(--muted)]"
                )}
              >
                {item.primary ? (
                  <span className="absolute -top-5 flex h-14 w-14 items-center justify-center rounded-[1.25rem] bg-[var(--accent)] shadow-[0_10px_22px_var(--accent-glow)]">
                    <Icon className="h-6 w-6 text-white" />
                  </span>
                ) : (
                  <>
                    <Icon className="h-5 w-5" />
                    <span>{item.label}</span>
                    {active && (
                      <span className="absolute bottom-1 h-1 w-1 rounded-full bg-[var(--accent)]" />
                    )}
                  </>
                )}
                {item.primary && <span className="mt-7">{item.label}</span>}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
