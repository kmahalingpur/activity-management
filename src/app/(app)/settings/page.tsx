"use client";

import Link from "next/link";
import { ChevronRight, Settings2, Users } from "lucide-react";
import { useAuth } from "@/components/providers/auth-provider";
import { Card, CardContent } from "@/components/ui/card";

export default function SettingsPage() {
  const { isAdmin } = useAuth();

  const links = [
    {
      href: "/settings/general",
      label: "General",
      description: "Currency and expense types",
      icon: Settings2,
      adminOnly: false,
    },
    {
      href: "/settings/users",
      label: "Users",
      description: "Manage staff accounts",
      icon: Users,
      adminOnly: true,
    },
  ];

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Settings</h1>
      <div className="space-y-2">
        {links
          .filter((l) => !l.adminOnly || isAdmin)
          .map((item) => {
            const Icon = item.icon;
            return (
              <Link key={item.href} href={item.href}>
                <Card className="transition-colors hover:border-sky-200 hover:bg-sky-50/40">
                  <CardContent className="flex items-center gap-3 pt-4">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-50 text-sky-700">
                      <Icon className="h-5 w-5" />
                    </span>
                    <div className="flex-1">
                      <p className="font-semibold">{item.label}</p>
                      <p className="text-sm text-slate-500">
                        {item.description}
                      </p>
                    </div>
                    <ChevronRight className="h-4 w-4 text-slate-400" />
                  </CardContent>
                </Card>
              </Link>
            );
          })}
      </div>
    </div>
  );
}
