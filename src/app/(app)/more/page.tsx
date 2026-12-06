"use client";

import Link from "next/link";
import {
  BarChart3,
  ChevronRight,
  LogOut,
  Settings,
  Users,
} from "lucide-react";
import { useAuth } from "@/components/providers/auth-provider";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

const links = [
  { href: "/agents", label: "Agents", icon: Users },
  { href: "/reports", label: "Reports", icon: BarChart3 },
  { href: "/settings", label: "Settings", icon: Settings },
];

export default function MorePage() {
  const { logout, appUser } = useAuth();

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold">More</h1>
        <p className="text-sm text-slate-500">
          {appUser?.name} · {appUser?.role}
        </p>
      </div>

      <div className="space-y-2">
        {links.map((item) => {
          const Icon = item.icon;
          return (
            <Link key={item.href} href={item.href}>
              <Card className="transition-colors hover:border-sky-200 hover:bg-sky-50/40">
                <CardContent className="flex items-center gap-3 pt-4">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-50 text-sky-700">
                    <Icon className="h-5 w-5" />
                  </span>
                  <p className="flex-1 font-semibold">{item.label}</p>
                  <ChevronRight className="h-4 w-4 text-slate-400" />
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>

      <Button
        variant="outline"
        className="w-full justify-start text-red-600 hover:bg-red-50 hover:text-red-700"
        onClick={() => void logout()}
      >
        <LogOut className="h-4 w-4" />
        Sign out
      </Button>
    </div>
  );
}
